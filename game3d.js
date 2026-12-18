
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas = document.getElementById('race3d');
if (!canvas) throw new Error('3D canvas topilmadi');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.setClearColor('#9dc7dc', 1);

const scene = new THREE.Scene();
scene.environment = null;
scene.background = new THREE.Color('#9dc7dc');
scene.fog = new THREE.Fog('#9dc7dc', 75, 220);
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 500);
scene.add(new THREE.HemisphereLight(0xdff2ff, 0x40513b, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
sun.position.set(-35, 65, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({ color: '#54784b', roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.16;
ground.receiveShadow = true;
scene.add(ground);

const trackGroup = new THREE.Group();
scene.add(trackGroup);
const carGroup = new THREE.Group();
scene.add(carGroup);
const remoteModels = new Map();
let playerModel = null;
let activeMap = '';
let cameraYawOffset = 0;
let cameraPitch = 8.2;
let cameraDragging = false;
let cameraLastX = 0;
let cameraLastY = 0;
canvas.style.touchAction = 'none';
canvas.addEventListener('pointerdown', event => {
  cameraDragging = true; cameraLastX = event.clientX; cameraLastY = event.clientY;
  canvas.setPointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!cameraDragging) return;
  const dx = event.clientX - cameraLastX; const dy = event.clientY - cameraLastY;
  cameraLastX = event.clientX; cameraLastY = event.clientY;
  cameraYawOffset -= dx * 0.006;
  cameraPitch = Math.max(3, Math.min(18, cameraPitch - dy * 0.035));
});
const stopCameraDrag = () => { cameraDragging = false; };
canvas.addEventListener('pointerup', stopCameraDrag);
canvas.addEventListener('pointercancel', stopCameraDrag);
canvas.addEventListener('lostpointercapture', stopCameraDrag);
const pickupModels = [];
const pedestrianModels = [];

const palettes = {
  city: { grass: '#54784b', road: '#292e35', curb: '#e7e7e1', accent: '#46b7e8', sky: '#8cb7d2' },
  openworld: { grass: '#2f4a38', road: '#30343a', curb: '#d9e1df', accent: '#67e7ff', sky: '#9fcbe0' },
  desert: { grass: '#bd8955', road: '#39312c', curb: '#f0d4a5', accent: '#e6a94e', sky: '#e9c28f' },
  forest: { grass: '#315d3b', road: '#242b27', curb: '#dce5d7', accent: '#79c98b', sky: '#9ebc9c' },
  snow: { grass: '#b7cbd0', road: '#4b5962', curb: '#f4fbff', accent: '#d7f5ff', sky: '#c8e0ed' }
};

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse?.(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(mat => mat.dispose());
      }
    });
  }
}

function ringMesh(innerX, innerZ, outerX, outerZ, material, y = 0) {
  const verts = [], indices = [];
  const segments = 180;
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    verts.push(c * outerX, y, s * outerZ, c * innerX, y, s * innerZ);
    if (i < segments) {
      const n = i * 2;
      indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function makeTrack(mapId) {
  clearGroup(trackGroup);
  pickupModels.length = 0;
  pedestrianModels.length = 0;
  const p = palettes[mapId] || palettes.city;
  scene.background.set(p.sky);
  scene.fog.color.set(p.sky);
  ground.material.color.set(p.grass);
  if (mapId === 'openworld') {
    // Detailed procedural city: modular roads, sidewalks, buildings, shop fronts,
    // street furniture and parked vehicles. Geometry is grouped by material where possible.
    const roadMat = new THREE.MeshStandardMaterial({ color: '#252a31', roughness: 0.94 });
    const asphaltEdge = new THREE.MeshStandardMaterial({ color: '#41474e', roughness: 1 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#aeb5b5', roughness: 0.96 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#d9dddd', roughness: 0.9 });
    const laneMat = new THREE.MeshStandardMaterial({ color: '#f2d98a', roughness: 0.8, emissive: '#5b4820', emissiveIntensity: 0.12 });
    const whiteLineMat = new THREE.MeshStandardMaterial({ color: '#e8eceb', roughness: 0.85 });
    const glassMats = ['#82b8c9', '#9ac5d0', '#567c91', '#b4cbd0'].map(c => new THREE.MeshStandardMaterial({ color:c, roughness:0.18, metalness:0.22, transparent:true, opacity:0.88, emissive:'#1b3440', emissiveIntensity:0.16 }));
    const facadeMats = ['#777d82','#a39a8b','#66737c','#8b8179','#c0b8a8','#59636a','#8e9998','#a9a49a'].map(c => new THREE.MeshStandardMaterial({ color:c, roughness:0.88 }));
    const trimMats = ['#303942','#48535b','#6c6258'].map(c => new THREE.MeshStandardMaterial({color:c,roughness:0.72}));
    const roofMat = new THREE.MeshStandardMaterial({color:'#424b52',roughness:0.95});
    const treeLeaf = new THREE.MeshStandardMaterial({color:'#315b3d',roughness:1});
    const treeLeaf2 = new THREE.MeshStandardMaterial({color:'#47734b',roughness:1});
    const trunkMat = new THREE.MeshStandardMaterial({color:'#594634',roughness:1});
    const lampMetal = new THREE.MeshStandardMaterial({color:'#343b40',metalness:0.65,roughness:0.42});
    const lampGlow = new THREE.MeshStandardMaterial({color:'#fff0bd',emissive:'#ffd987',emissiveIntensity:1.5});

    // Main avenue grid with shoulders and sidewalks.
    for (const z of [-80,-40,0,40,80]) {
      const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(220, 16), asphaltEdge);
      shoulder.rotation.x=-Math.PI/2; shoulder.position.set(0,-0.005,z); trackGroup.add(shoulder);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(220, 11.8), roadMat);
      road.rotation.x=-Math.PI/2; road.position.set(0,0.018,z); road.receiveShadow=true; trackGroup.add(road);
      for (const side of [-1,1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(220,0.06,0.16),whiteLineMat);
        edge.position.set(0,0.055,z+side*5.35); trackGroup.add(edge);
      }
      for (let x=-105;x<=105;x+=12) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(5.2,0.025,0.13),laneMat);
        dash.position.set(x,0.055,z); trackGroup.add(dash);
      }
      // Crosswalks at every intersection.
      for (const x of [-80,-40,0,40,80]) {
        for (let k=-4;k<=4;k++) {
          const stripe=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.035,5.2),whiteLineMat);
          stripe.position.set(x+k*0.95,0.06,z+7.4); trackGroup.add(stripe);
        }
      }
    }
    for (const x of [-80,-40,0,40,80]) {
      const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(16,220),asphaltEdge);
      shoulder.rotation.x=-Math.PI/2; shoulder.position.set(x,-0.004,0); trackGroup.add(shoulder);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(11.8,220),roadMat);
      road.rotation.x=-Math.PI/2; road.position.set(x,0.02,0); road.receiveShadow=true; trackGroup.add(road);
      for (const side of [-1,1]) {
        const edge=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.06,220),whiteLineMat);
        edge.position.set(x+side*5.35,0.055,0); trackGroup.add(edge);
      }
      for(let z=-105;z<=105;z+=12){
        const dash=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.025,5.2),laneMat);
        dash.position.set(x,0.055,z); trackGroup.add(dash);
      }
    }

    // Repeated city blocks. Upper windows are instanced to keep the city smooth on mid-range PCs.
    const windowGeo = new THREE.BoxGeometry(1.05, 1.35, 0.09);
    const windowBatch = new THREE.InstancedMesh(windowGeo, glassMats[1], 12000);
    windowBatch.castShadow = false; windowBatch.receiveShadow = true;
    const windowDummy = new THREE.Object3D();
    let windowCount = 0;
    for (let gx=-3;gx<=3;gx++) for(let gz=-3;gz<=3;gz++) {
      const cx=gx*40, cz=gz*40;
      if (Math.abs(cx)<12 && Math.abs(cz)<12) continue;
      const sidewalk=new THREE.Mesh(new THREE.BoxGeometry(25.5,0.24,25.5),sidewalkMat);
      sidewalk.position.set(cx,0.02,cz); sidewalk.receiveShadow=true; trackGroup.add(sidewalk);
      const curb=new THREE.Mesh(new THREE.BoxGeometry(25.5,0.18,0.34),curbMat);
      for(const side of [-1,1]) { const c=curb.clone(); c.position.set(cx,0.15,cz+side*12.55); trackGroup.add(c); }
      // Three different building footprints per block, like the original collision map.
      for(let i=0;i<3;i++) {
        const w=6.2+(i%2)*1.2, d=7.4+((i+gx+gz+12)%3)*1.1;
        const h=10+((i*7+gx*5+gz*3+60)%7)*3.1;
        const bx=cx-8+i*8, bz=cz+(i%2?4:-4);
        const mat=facadeMats[Math.abs(i*3+gx*5+gz*7)%facadeMats.length];
        const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
        body.position.set(bx,h/2+0.2,bz); body.castShadow=true; body.receiveShadow=true; trackGroup.add(body);
        const plinth=new THREE.Mesh(new THREE.BoxGeometry(w+0.18,1.25,d+0.18),trimMats[(i+gx+gz+12)%trimMats.length]);
        plinth.position.set(bx,0.85,bz); trackGroup.add(plinth);
        const roof=new THREE.Mesh(new THREE.BoxGeometry(w+0.35,0.32,d+0.35),roofMat);
        roof.position.set(bx,h+0.38,bz); roof.castShadow=true; trackGroup.add(roof);
        // Shop windows / glass entrance at street level.
        for(let wx=-1;wx<=1;wx++) {
          const shopGlass=new THREE.Mesh(new THREE.BoxGeometry(1.45,0.78,0.08),glassMats[(i+wx+4)%glassMats.length]);
          shopGlass.position.set(bx+wx*1.8,1.75,bz-d/2-0.055); trackGroup.add(shopGlass);
          const shopFrame=new THREE.Mesh(new THREE.BoxGeometry(1.58,0.1,0.12),trimMats[0]);
          shopFrame.position.set(bx+wx*1.8,2.2,bz-d/2-0.08); trackGroup.add(shopFrame);
        }
        // Upper-floor windows on two visible facades, batched into one draw object.
        for(let floor=1;floor<Math.min(7,h/3);floor++) for(let col=-1;col<=1;col++) {
          for(const side of [-1,1]) {
            windowDummy.position.set(bx+col*1.75,1.7+floor*2.8,bz+side*(d/2+0.055));
            windowDummy.rotation.set(0,0,0); windowDummy.updateMatrix();
            windowBatch.setMatrixAt(windowCount++,windowDummy.matrix);
            windowDummy.position.set(bx+side*(w/2+0.055),1.7+floor*2.8,bz+col*1.75);
            windowDummy.rotation.set(0,Math.PI/2,0); windowDummy.updateMatrix();
            windowBatch.setMatrixAt(windowCount++,windowDummy.matrix);
          }
        }
        // Rooftop equipment gives the skyline a less repetitive silhouette.
        const hvac=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.8,1.2),trimMats[1]);
        hvac.position.set(bx+w*0.22,h+0.9,bz); trackGroup.add(hvac);
        if(i===1){
          const sign=new THREE.Mesh(new THREE.BoxGeometry(w*0.7,0.65,0.16),new THREE.MeshStandardMaterial({color:['#c84f42','#277d91','#d19b38'][(gx-gz+12)%3],emissive:'#311b16',emissiveIntensity:0.25}));
          sign.position.set(bx,3.1,bz-d/2-0.16); trackGroup.add(sign);
        }
      }
      // Small landscaped islands and trees on selected corners.
      for(const side of [-1,1]) {
        const planter=new THREE.Mesh(new THREE.BoxGeometry(2.5,0.42,2.5),trimMats[1]);
        planter.position.set(cx+side*10,0.33,cz+10); trackGroup.add(planter);
        const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.3,2.6,8),trunkMat);
        trunk.position.set(cx+side*10,1.75,cz+10); trackGroup.add(trunk);
        const crown=new THREE.Mesh(new THREE.SphereGeometry(1.65,10,8),treeLeaf);
        crown.position.set(cx+side*10,3.35,cz+10); crown.castShadow=true; trackGroup.add(crown);
        const crown2=new THREE.Mesh(new THREE.SphereGeometry(1.15,9,7),treeLeaf2);
        crown2.position.set(cx+side*10+0.55,3.8,cz+10-0.35); trackGroup.add(crown2);
      }
    }

    windowBatch.count = windowCount; windowBatch.instanceMatrix.needsUpdate = true;
    trackGroup.add(windowBatch);

    // Streetlights along the avenues.
    for(const axis of ['x','z']) for(const lane of [-1,1]) for(let t=-90;t<=90;t+=30) {
      const x=axis==='x'?t:lane*7.4, z=axis==='x'?lane*7.4:t;
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.16,6.8,8),lampMetal);
      pole.position.set(x,3.4,z); trackGroup.add(pole);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(1.25,0.12,0.12),lampMetal);
      arm.position.set(x+(axis==='x'?0.5:0),6.55,z+(axis==='z'?0.5:0)); trackGroup.add(arm);
      const bulb=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.18,0.38),lampGlow);
      bulb.position.set(x+(axis==='x'?1:0),6.42,z+(axis==='z'?1:0)); trackGroup.add(bulb);
    }

    // Parked traffic: a few low-detail but recognizable cars at curbside.
    const parkedColors=['#b63f36','#d7dce0','#263c55','#b7a36e','#315d52','#22272d'];
    for(let i=0;i<24;i++) {
      const car=new THREE.Group();
      const color=new THREE.MeshStandardMaterial({color:parkedColors[i%parkedColors.length],metalness:0.45,roughness:0.35});
      const body=new THREE.Mesh(new THREE.BoxGeometry(1.75,0.72,3.6),color); body.position.y=0.68; car.add(body);
      const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.35,0.65,1.65),glassMats[i%glassMats.length]); cabin.position.set(0,1.25,0.1); car.add(cabin);
      const wheelMat=new THREE.MeshStandardMaterial({color:'#15191d',roughness:0.9});
      for(const x of [-0.88,0.88]) for(const z of [-1.15,1.15]) {
        const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.18,12),wheelMat); wheel.rotation.z=Math.PI/2; wheel.position.set(x,0.38,z); car.add(wheel);
      }
      const side=(i%2?1:-1), row=Math.floor(i/2), road=row%5;
      if(i%4<2) { car.position.set(-88+row*16,0,side*(road*40+8.4)); car.rotation.y=0; }
      else { car.position.set(side*(road*40+8.4),0,-88+row*16); car.rotation.y=Math.PI/2; }
      trackGroup.add(car);
    }

    // Central plaza and fountain.
    const plaza=new THREE.Mesh(new THREE.CylinderGeometry(13,13,0.28,48),new THREE.MeshStandardMaterial({color:'#929d9c',roughness:0.88}));
    plaza.position.y=0.13; plaza.receiveShadow=true; trackGroup.add(plaza);
    const fountainBase=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.8,0.85,32),new THREE.MeshStandardMaterial({color:'#687a80',roughness:0.35,metalness:0.25}));
    fountainBase.position.y=0.65; trackGroup.add(fountainBase);
    const water=new THREE.Mesh(new THREE.CylinderGeometry(3.9,3.9,0.12,32),new THREE.MeshStandardMaterial({color:'#5aa9c0',roughness:0.18,metalness:0.35,transparent:true,opacity:0.9}));
    water.position.y=1.12; trackGroup.add(water);
    const fountainJet=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.3,2.2,12),new THREE.MeshStandardMaterial({color:'#b8e9f5',transparent:true,opacity:0.72}));
    fountainJet.position.y=2.2; trackGroup.add(fountainJet);

    // Floating optional destinations and collectible coins.
    const missionPoints=[[-78,62],[82,5],[0,0]];
    missionPoints.forEach(([x,z],i)=>{
      const marker=new THREE.Mesh(new THREE.TorusGeometry(4.2,0.22,10,32),new THREE.MeshStandardMaterial({color:i===0?'#ffdd66':i===1?'#67efff':'#91ff77',emissive:i===0?'#b69a55':i===1?'#2d91a1':'#4ba443',emissiveIntensity:1.8}));
      marker.rotation.x=Math.PI/2; marker.position.set(x,0.8,z); trackGroup.add(marker);
    });
    const coinPositions=[[-68,62],[40,-40],[82,20],[-40,40],[68,82],[-82,-62],[20,40],[40,82],[-40,-82],[82,-40],[0,62],[-68,-20]];
    coinPositions.forEach(([x,z],i)=>{
      const coin=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,0.18,20),new THREE.MeshStandardMaterial({color:'#ffd85a',emissive:'#9f7610',emissiveIntensity:1.6,metalness:0.82,roughness:0.18}));
      coin.rotation.z=Math.PI/2; coin.position.set(x,1.25,z); coin.userData.pickupId=i; trackGroup.add(coin); pickupModels.push(coin);
    });
    // Pedestrians in safe sidewalk areas.
    for(let i=0;i<22;i++) {
      const person=new THREE.Group();
      const clothes=new THREE.MeshStandardMaterial({color:['#e7a15c','#74a8cf','#d06464','#80b978','#b09acb'][i%5],roughness:0.72});
      const skin=new THREE.MeshStandardMaterial({color:['#d5a17a','#9d6a46','#efc3a2','#74442f'][i%4],roughness:0.8});
      const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.34,1.05,4,8),clothes); body.position.y=1.15;
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.29,12,8),skin); head.position.y=2.05;
      person.add(body,head); person.position.set(-92+(i*37)%184,0.05,-92+(i*53)%184);
      person.userData.homeX=person.position.x; person.userData.homeZ=person.position.z; person.userData.phase=i*0.7;
      person.userData.speed=1.2+(i%4)*0.3; person.userData.walkingAway=false; trackGroup.add(person); pedestrianModels.push(person);
    }
    activeMap=mapId;
    return;
  }

  const roadMat = new THREE.MeshStandardMaterial({ color: p.road, roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: p.curb, roughness: 0.8 });
  const lineMat = new THREE.MeshStandardMaterial({ color: '#f4f4ed', roughness: 0.8 });
  trackGroup.add(ringMesh(28, 16, 43, 29, curbMat, -0.03));
  trackGroup.add(ringMesh(29, 17, 42, 28, roadMat, 0.015));
  trackGroup.add(ringMesh(28.8, 16.8, 29.25, 17.25, lineMat, 0.04));
  trackGroup.add(ringMesh(41.7, 27.7, 42.2, 28.2, lineMat, 0.04));

  // Dashed center lane markings.
  for (let i = 0; i < 90; i += 2) {
    const a = i / 90 * Math.PI * 2;
    const x = Math.cos(a) * 35.5;
    const z = Math.sin(a) * 23.5;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.035, 0.16), lineMat);
    dash.position.set(x, 0.075, z);
    dash.rotation.y = -a;
    trackGroup.add(dash);
  }

  // Scenery around the circuit.
  const treeMat = new THREE.MeshStandardMaterial({ color: mapId === 'snow' ? '#557c87' : mapId === 'desert' ? '#9a713f' : '#245338', roughness: 1 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#604b36' });
  for (let i = 0; i < 54; i++) {
    const a = i / 54 * Math.PI * 2;
    const r = 53 + (i % 4) * 4;
    const x = Math.cos(a) * r, z = Math.sin(a) * (37 + (i % 4) * 3);
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 2.8, 7), trunkMat);
    trunk.position.y = 1.3;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(mapId === 'desert' ? 1.9 : 2.5, 5.5, 7), treeMat);
    crown.position.y = 4.6;
    trunk.castShadow = crown.castShadow = true;
    tree.add(trunk, crown);
    tree.position.set(x, 0, z);
    trackGroup.add(tree);
  }

  if (mapId === 'city') {
    const buildingMats = ['#526477', '#39485c', '#6b7180'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      const r = 67 + (i % 3) * 5;
      const b = new THREE.Mesh(new THREE.BoxGeometry(5 + (i % 2), 8 + (i % 4) * 3, 5), buildingMats[i % buildingMats.length]);
      b.position.set(Math.cos(a) * r, b.geometry.parameters.height / 2, Math.sin(a) * r);
      b.castShadow = true; b.receiveShadow = true;
      trackGroup.add(b);
    }
  }
  // Start/finish stripe.
  const start = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 11), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
  start.position.set(35, 0.11, 0);
  trackGroup.add(start);
  for (let i = 0; i < 8; i++) {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 1.35), new THREE.MeshStandardMaterial({ color: i % 2 ? '#222222' : '#ffffff' }));
    tile.position.set(35, 0.15, -4.7 + i * 1.35);
    trackGroup.add(tile);
  }
  activeMap = mapId;
}

function makeCar(car) {
  const root = new THREE.Group();
  const color = car?.color || '#ff5a36';
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: '#111923', metalness: 0.2, roughness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: '#83c9e6', metalness: 0.25, roughness: 0.12, transparent: true, opacity: 0.82 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd4dc', metalness: 0.85, roughness: 0.22 });
  const light = new THREE.MeshStandardMaterial({ color: '#fff3c5', emissive: '#ffdf8a', emissiveIntensity: 1.2 });
  const rearLight = new THREE.MeshStandardMaterial({ color: '#ff332c', emissive: '#ff1000', emissiveIntensity: 0.9 });

  const id = car?.id || 'starter';
  const profiles = {
    starter: [1.82,3.75,0.96], sprint: [1.92,4.18,0.78], vortex: [2.12,4.55,1.30],
    falcon: [1.94,4.48,0.84], blaze: [2.02,4.22,0.78], phantom: [2.04,4.72,1.02],
    titan: [2.18,4.85,1.42], comet: [1.88,4.05,0.70], neon: [1.98,4.24,0.74],
    thunder: [2.08,4.58,0.91], racer: [2.12,4.38,0.73], legend: [2.16,4.62,0.80],
    nightwolf: [2.10,4.52,0.82], solar: [2.18,4.66,0.66], quantum: [2.20,4.42,0.62],
    cypher: [2.14,4.36,0.64], hyper: [2.24,4.74,0.60]
  };
  const [width, length, height] = profiles[id] || profiles.starter;
  const suv = ['titan', 'vortex', 'phantom'].includes(id);
  const truck = id === 'titan';
  const hyper = ['hyper', 'cypher', 'quantum', 'solar'].includes(id);
  const wheelRadius = suv ? 0.48 : ['titan','vortex'].includes(id) ? 0.5 : 0.39;
  const accentMat = new THREE.MeshStandardMaterial({ color: ['neon','quantum','cypher'].includes(id) ? '#a5fff3' : '#171b21', metalness: 0.5, roughness: 0.3 });
  const glowMat = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: ['neon','quantum','cypher','hyper'].includes(id) ? 1.5 : 0.35 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, length), paint);
  body.position.y = 0.78 + height / 2;
  body.castShadow = true; body.receiveShadow = true;
  root.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, height * 0.24, length * 0.31), paint);
  hood.position.set(0, 0.8 + height * 0.48, -length * 0.31);
  root.add(hood);

  const cabinGeo = suv ? new THREE.BoxGeometry(width * 0.78, 0.92, length * 0.48) :
    new THREE.BoxGeometry(width * 0.76, hyper ? 0.52 : 0.68, length * 0.43);
  const cabin = new THREE.Mesh(cabinGeo, glass);
  cabin.position.set(0, 1.25 + (suv ? 0.2 : 0), 0.05);
  cabin.castShadow = true;
  root.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.12, length * 0.35), paint);
  roof.position.set(0, cabin.position.y + (suv ? 0.49 : 0.36), 0.08);
  root.add(roof);

  // Wheels and metallic hubs.
  for (const x of [-width * 0.53, width * 0.53]) {
    for (const z of [-length * 0.32, length * 0.32]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.28, 18), dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.52, z);
      wheel.castShadow = true;
      root.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.47, wheelRadius * 0.47, 0.3, 12), chrome);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wheel.position);
      root.add(hub);
    }
  }
  const front = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.13, 0.1), dark);
  front.position.set(0, 0.92, -length / 2 - 0.025);
  root.add(front);
  for (const x of [-width * 0.32, width * 0.32]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), light);
    lamp.position.set(x, 1.0, -length / 2 - 0.08);
    root.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.08), rearLight);
    tail.position.set(x, 0.96, length / 2 + 0.07);
    root.add(tail);
  }
  if (hyper || ['falcon', 'racer', 'blaze'].includes(id)) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 1.15, 0.12, 0.35), dark);
    wing.position.set(0, 1.45, length * 0.43);
    root.add(wing);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), chrome);
    post.position.set(0, 1.25, length * 0.43);
    root.add(post);
  }
  if (truck) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, 0.14, length * 0.24), chrome);
    rack.position.set(0, 2.2, 0.05);
    root.add(rack);
  }
  // Individual body kits make every catalogue car visually distinct.
  const addBox = (w, h, d, x, y, z, mat = accentMat) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    part.position.set(x, y, z); part.castShadow = true; root.add(part);
  };
  if (['sprint','comet','blaze','racer','legend','nightwolf'].includes(id)) {
    addBox(width * 1.08, 0.12, 0.34, 0, 0.73, -length * 0.43);
    addBox(0.13, 0.28, 0.12, -width * 0.34, 0.72, -length * 0.38);
    addBox(0.13, 0.28, 0.12, width * 0.34, 0.72, -length * 0.38);
  }
  if (['thunder','blaze'].includes(id)) {
    addBox(width * 0.34, 0.2, 0.62, 0, 1.22, -length * 0.31, dark);
  }
  if (['neon','cypher','quantum'].includes(id)) {
    addBox(0.10, 0.12, length * 0.68, -width * 0.49, 0.62, 0, glowMat);
    addBox(0.10, 0.12, length * 0.68, width * 0.49, 0.62, 0, glowMat);
  }
  if (['solar','quantum','hyper'].includes(id)) {
    addBox(0.16, 0.42, 0.22, 0, 1.72, 0.1, chrome);
    addBox(width * 0.7, 0.08, 0.5, 0, 1.02, -length * 0.49, chrome);
  }
  if (['falcon','phantom','legend'].includes(id)) {
    addBox(width * 0.7, 0.08, length * 0.24, 0, 0.76, 0.05, chrome);
  }
  if (id === 'nightwolf') {
    addBox(width * 0.84, 0.13, 0.22, 0, 1.56, length * 0.42, paint);
  }
  if (id === 'titan') {
    addBox(width * 0.76, 0.12, length * 0.2, 0, 2.28, 0.05, chrome);
  }
  if (id === 'vortex') {
    addBox(width * 0.78, 0.16, 0.18, 0, 1.02, -length * 0.5, chrome);
  }
  // Extra road-car details: bumpers, grille, mirrors, side skirts and rear diffuser.
  addBox(width * 0.92, 0.16, 0.22, 0, 0.72, -length * 0.49, dark);
  addBox(width * 0.90, 0.15, 0.22, 0, 0.72, length * 0.49, dark);
  addBox(width * 0.38, 0.28, 0.075, 0, 0.93, -length * 0.505, chrome);
  for (const side of [-1, 1]) {
    addBox(0.22, 0.16, 0.34, side * width * 0.48, 1.28, -length * 0.12, dark);
    addBox(0.12, 0.1, length * 0.58, side * width * 0.5, 0.68, 0, accentMat);
  }
  addBox(width * 0.68, 0.16, 0.18, 0, 0.66, length * 0.48, dark);
  root.userData.carId = id;
  return root;
}

function trackPoint(progress, lane = 0) {
  if (window.__turboGame?.()?.race?.mode?.startsWith('openworld')) {
    const race = window.__turboGame().race;
    return {
      position: new THREE.Vector3(race.worldX || 0, 0, race.worldZ || 48),
      yaw: race.yaw || Math.PI
    };
  }
  const f = ((progress % 1) + 1) % 1;
  const a = f * Math.PI * 2;
  const x = Math.cos(a) * (35.5 + lane * 3.2);
  const z = Math.sin(a) * (23.5 + lane * 2.3);
  const tangent = new THREE.Vector3(-Math.sin(a) * 35.5, 0, Math.cos(a) * 23.5).normalize();
  return { position: new THREE.Vector3(x, 0, z), yaw: Math.atan2(-tangent.x, -tangent.z) };
}

function ensurePlayer(car) {
  if (playerModel?.userData.carId === car.id) return;
  if (playerModel) carGroup.remove(playerModel);
  playerModel = makeCar(car);
  carGroup.add(playerModel);
}

function ensureRemote(key, car) {
  let model = remoteModels.get(key);
  if (!model || model.userData.carId !== car.id) {
    if (model) carGroup.remove(model);
    model = makeCar(car);
    remoteModels.set(key, model);
    carGroup.add(model);
  }
  return model;
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize);
resize();

function animate() {
  requestAnimationFrame(animate);
  const game = window.__turboGame?.();
  const race = game?.race;
  if (!race) {
    renderer.render(scene, camera);
    return;
  }
  const mapId = race.mapId || game.state.mapId || 'city';
  if (mapId !== activeMap) makeTrack(mapId);
  ensurePlayer(race.car || game.carById(game.state.selected));
  const me = trackPoint(race.progress, race.lane);
  playerModel.position.copy(me.position);
  playerModel.position.y = 0.04;
  playerModel.rotation.y = me.yaw;
  if (mapId === 'openworld') {
    pickupModels.forEach((coin, i) => {
      coin.rotation.y += 0.04;
      const pickup = race.pickups?.[i];
      coin.visible = !pickup?.collected;
    });
    pedestrianModels.forEach(person => {
      const dx = person.position.x - playerModel.position.x;
      const dz = person.position.z - playerModel.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 11) {
        person.userData.walkingAway = true;
        person.position.x += (distance > 0.1 ? dx / distance : 1) * person.userData.speed * 0.025;
        person.position.z += (distance > 0.1 ? dz / distance : 0) * person.userData.speed * 0.025;
      } else if (person.userData.walkingAway) {
        const hx = person.userData.homeX - person.position.x;
        const hz = person.userData.homeZ - person.position.z;
        const hd = Math.hypot(hx, hz);
        if (hd < 2) person.userData.walkingAway = false;
        else {
          person.position.x += hx / hd * person.userData.speed * 0.012;
          person.position.z += hz / hd * person.userData.speed * 0.012;
        }
      } else {
        person.position.x += Math.sin(performance.now() * 0.0004 + person.userData.phase) * 0.008;
        person.position.z += Math.cos(performance.now() * 0.00035 + person.userData.phase) * 0.008;
      }
    });
  }

  const opponents = race.mode === 'online' ? (race.opponents || []) : race.mode === 'openworld-online' ? (race.opponents || []) : (race.bots || []);
  const alive = new Set();
  if (race.mode === 'openworld-online') {
    const remoteOpponents = opponents;
    remoteOpponents.forEach((opponent, i) => {
      const key = opponent.id || `remote${i}`;
      alive.add(key);
      const car = game.carById(opponent.carId || 'starter');
      const model = ensureRemote(key, car);
      model.position.set(Number(opponent.x) || 0, 0.04, Number(opponent.z) || 48);
      model.rotation.y = Number(opponent.yaw) || 0;
    });
  } else opponents.forEach((opponent, i) => {
    const key = opponent.id || `bot${i}`;
    alive.add(key);
    const car = game.carById(opponent.carId || ['sprint', 'vortex', 'falcon'][i % 3]);
    const model = ensureRemote(key, car);
    const pt = trackPoint(opponent.progress || 0, opponent.lane || (i - 1) * 0.22);
    model.position.copy(pt.position);
    model.position.y = 0.04;
    model.rotation.y = pt.yaw;
  });
  for (const [key, model] of remoteModels) {
    if (!alive.has(key)) {
      carGroup.remove(model);
      remoteModels.delete(key);
    }
  }

  const cameraYaw = me.yaw + cameraYawOffset;
  const forward = new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
  const desiredCamera = playerModel.position.clone().addScaledVector(forward, -15);
  desiredCamera.y += cameraPitch;
  camera.position.lerp(desiredCamera, 0.095);
  const look = playerModel.position.clone().addScaledVector(forward, 9);
  look.y += 1.25;
  camera.lookAt(look);
  renderer.render(scene, camera);
}
makeTrack('city');
animate();

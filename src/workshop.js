import * as THREE from 'three';

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Long, low-contrast ash fibres. The tile repeats only beyond the exhibit.
function woodTexture() {
  const texture = canvasTexture(768, 384, (ctx, w, h) => {
    const rand = seededRandom(1557);
    const data = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const growth = Math.sin(y * Math.PI * 2 / 96);
      for (let x = 0; x < w; x++) {
        const u = x / w * Math.PI * 2;
        const curl = 4.2 * Math.sin(u + y * .019) + 1.25 * Math.sin(u * 3 - y * .027);
        const fibre = .5 + .5 * Math.sin(y * Math.PI * 2 / 8 + curl * .60);
        const c = growth * 2.2 - Math.pow(fibre, 4) * 4 + rand() * 2;
        const i = (y * w + x) * 4;
        data.data[i] = 199 + c;
        data.data[i + 1] = 171 + c;
        data.data[i + 2] = 137 + c;
        data.data[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    for (let k = 0; k < 150; k++) {
      const x = rand() * w, y = rand() * h;
      ctx.strokeStyle = 'rgba(96,70,40,' + (.027 + rand() * .06) + ')';
      ctx.lineWidth = .3 + rand() * .5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 17, y + rand() * 1.7, x + 25 + rand() * 55, y + rand() * 1.1);
      ctx.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

// A distant window view is painted once at low spatial contrast, so small teeth
// and chain pins always have the sharpest edges in the frame.
function gardenTexture() {
  return canvasTexture(480, 320, (ctx, w, h) => {
    const rand = seededRandom(81223);
    const air = ctx.createLinearGradient(0, 0, w * .6, h);
    air.addColorStop(0, '#e2e9e5');
    air.addColorStop(.56, '#efede2');
    air.addColorStop(1, '#c4c4aa');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);
    function cloud(x, y, radius, color) {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color.replace(/,[^,]+\)$/, ',0)'));
      ctx.fillStyle = grad;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 45; i++) cloud(rand() * w, h * (.72 + .4 * rand()), 18 + rand() * 100, 'rgba(136,150,128,.26)');
    ctx.save();
    ctx.filter = 'blur(4px)';
    ctx.lineCap = 'round';
    for (const [x, y, cx, cy, endX, endY, weight] of [
      [-30, 220, 42, 92, 175, 36, 9], [8, 157, 52, 120, 87, 61, 7],
      [31, 125, 105, 120, 186, 94, 4], [472, 4, 408, 70, 347, 87, 5],
    ]) {
      ctx.strokeStyle = 'rgba(113,98,82,.34)';
      ctx.lineWidth = weight;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, endX, endY);
      ctx.stroke();
    }
    ctx.restore();
    for (const [cx, cy, sx, sy] of [[24, 111, 115, 57], [115, 62, 86, 53], [173, 40, 42, 39], [412, 26, 75, 57]]) {
      for (let i = 0; i < 70; i++) {
        const angle = rand() * Math.PI * 2, r = Math.sqrt(rand());
        cloud(cx + sx * Math.cos(angle) * r, cy + sy * Math.sin(angle) * r,
          4 + rand() * 16, rand() < .65 ? 'rgba(214,174,171,.43)' : 'rgba(252,237,222,.75)');
      }
    }
  });
}

// HDR radiance of a warm studio, represented by softened rectangular luminaires.
// The environment illuminates metals even when all surfaces use modest roughness.
function studioRadiance() {
  const w = 256, h = 128, data = new Float32Array(w * h * 4);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const softRect = (x, y, cx, cy, hx, hy) => {
    const d = Math.max(Math.abs(wrap(x - cx)) / hx, Math.abs(y - cy) / hy);
    return Math.max(0, Math.min(1, (1.08 - d) / .16));
  };
  for (let y = 0; y < h; y++) {
    const lat = (y / h - .5) * Math.PI;
    const up = Math.max(0, Math.sin(lat));
    for (let x = 0; x < w; x++) {
      const lon = (x / w - .5) * Math.PI * 2;
      const window = softRect(lon, lat, 2.3, .39, .68, .48);
      const strip = softRect(lon, lat, -.47, .35, .13, .48);
      const bounce = softRect(lon, lat, .62, .97, .74, .13);
      const base = .15 + up * .35;
      const i = (y * w + x) * 4;
      data[i] = base * 1.09 + window * 3.9 + strip * 2.2 + bounce * 1.6;
      data[i + 1] = base + window * 4.0 + strip * 1.9 + bounce * 1.53;
      data[i + 2] = base * .89 + window * 4.1 + strip * 1.53 + bounce * 1.38;
      data[i + 3] = 1;
    }
  }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

export function createWorkshop(renderer, scene) {
  const previousEnvironment = scene.environment;
  const previousBackground = scene.background;
  const previousFog = scene.fog;
  const background = new THREE.Color('#e5ddcf');
  const fog = new THREE.FogExp2('#e5ddcf', .17);
  scene.background = background;
  scene.fog = fog;
  const group = new THREE.Group();
  group.name = 'Daylight workshop';
  scene.add(group);
  let reflectionTarget;
  const hdr = studioRadiance();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    reflectionTarget = pmrem.fromEquirectangular(hdr);
    scene.environment = reflectionTarget.texture;
  } finally {
    hdr.dispose();
    pmrem.dispose();
  }

  const textures = [];
  const geometries = new Set();
  const materials = new Set();
  const mesh = (geometry, material, parent) => {
    geometries.add(geometry);
    materials.add(material);
    const m = new THREE.Mesh(geometry, material);
    m.raycast = () => {};
    (parent || group).add(m);
    return m;
  };
  const box = (size, position, mat, parent) => {
    const m = mesh(new THREE.BoxGeometry(...size), mat, parent);
    m.position.set(...position);
    return m;
  };
  const surface = new THREE.Group();
  group.add(surface);
  surface.position.y = -.36;
  const grain = woodTexture();
  grain.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  textures.push(grain);
  const timber = new THREE.MeshStandardMaterial({map: grain, roughness: .88});
  const worktop = mesh(new THREE.PlaneGeometry(6, 3.6), timber, surface);
  worktop.rotation.x = -Math.PI / 2;
  worktop.receiveShadow = true;

  // Broad contact shading is deliberately soft; live cast shadows give the
  // contact edges their real, configuration-dependent geometry.
  const contact = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(64,44,31,.21)');
    g.addColorStop(.47, 'rgba(64,44,31,.115)');
    g.addColorStop(1, 'rgba(64,44,31,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  textures.push(contact);
  const shade = mesh(new THREE.PlaneGeometry(1.58, .63),
    new THREE.MeshBasicMaterial({map:contact, transparent:true, depthWrite:false}), surface);
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = .0006;

  const plaster = new THREE.MeshStandardMaterial({color:'#e9e4d8',roughness:1});
  const frame = new THREE.MeshStandardMaterial({color:'#b69c7d',roughness:.8});
  const sill = new THREE.MeshStandardMaterial({color:'#b8a389',roughness:.82});
  const wall = box([8, 3.4, .08], [0, .76, -1.06], plaster);
  wall.receiveShadow = true;
  const glassMap = gardenTexture();
  textures.push(glassMap);
  const glass = mesh(new THREE.PlaneGeometry(1.56, 1.02), new THREE.MeshBasicMaterial({map:glassMap}));
  glass.position.set(-1.42, .51, -.996);
  const winLeft = -2.20, winRight = -.64;
  for (const x of [winLeft, winLeft + .51, winLeft + 1.03, winRight]) {
    box([.023, 1.07, .032], [x, .52, -.979], frame);
  }
  for (const y of [0, .51, 1.02]) box([1.58, .022, .035], [-1.42, y, -.978], frame);
  box([1.69, .034, .086], [-1.42, -.027, -.967], sill);

  const key = new THREE.DirectionalLight(0xfff3dc, 2.15);
  key.position.set(-1.18, 2.14, 1.35);
  key.target.position.set(0, -.08, 0);
  Object.assign(key.shadow.camera, {left:-1, right:1, top:1.08, bottom:-.91, near:.35, far:5.5});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .0008;
  key.shadow.bias = -.00015;
  group.add(key, key.target);
  const fill = new THREE.HemisphereLight(0xf1f4fb, 0xb99876, 1.05);
  const rim = new THREE.DirectionalLight(0xf9d8b8, .84);
  rim.position.set(1.2,.85,-.67);
  group.add(fill, rim);

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0,-.005);
  petalShape.bezierCurveTo(-.005,-.0002,-.004,.0038,-.0013,.005);
  petalShape.lineTo(0,.0038);
  petalShape.lineTo(.0012,.005);
  petalShape.bezierCurveTo(.0049,.0032,.0049,0,0,-.005);
  const petalGeo = new THREE.ShapeGeometry(petalShape,4);
  const petalMat = new THREE.MeshBasicMaterial({color:'#d6a8a1',side:THREE.DoubleSide,transparent:true,opacity:.68,depthWrite:false});
  const petalMesh = new THREE.InstancedMesh(petalGeo,petalMat,5);
  petalMesh.raycast = () => {};
  petalMesh.frustumCulled = false;
  geometries.add(petalGeo);
  materials.add(petalMat);
  group.add(petalMesh);
  const transform = new THREE.Object3D();
  const random = seededRandom(21345);
  const petalSeeds = Array.from({length:5}, () => [random(),random(),random(),random()]);
  let lastPetalTime = -Infinity;
  const update = (time, petals=true) => {
    petalMesh.visible = Boolean(petals);
    if (!petals || time === lastPetalTime) return;
    lastPetalTime = time;
    for (let i = 0; i < petalSeeds.length; i++) {
      const [x,y,z,phase] = petalSeeds[i];
      const t = time * (.034 + .015*z) + y;
      const oscillation = t*16 + phase*7;
      transform.position.set(-1.78 + x*1.09 + .037*Math.sin(oscillation),
        .99 - (t - Math.floor(t))*.958, -.91 + z*.027);
      transform.rotation.set(Math.sin(oscillation)*.95, oscillation*.6, .84*Math.cos(oscillation));
      transform.scale.setScalar(.78+x*.5);
      transform.updateMatrix();
      petalMesh.setMatrixAt(i,transform.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  };

  let currentQuality;
  function setQuality(name='Balanced') {
    const quality = String(name).toLowerCase();
    if (quality === currentQuality) return;
    currentQuality = quality;
    const resolution = {performance:0,balanced:512,high:1024,cinematic:2048}[quality] ?? 512;
    renderer.shadowMap.enabled = resolution > 0;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.castShadow = resolution > 0;
    if (key.shadow.map) {
      key.shadow.map.dispose();
      key.shadow.map = null;
    }
    if (resolution) key.shadow.mapSize.set(resolution,resolution);
    renderer.shadowMap.needsUpdate = true;
  }
  setQuality();
  update(0,true);
  return {
    setFloor(y) { if (Number.isFinite(y)) surface.position.y = y; },
    setQuality,
    update,
    dispose() {
      group.removeFromParent();
      if (scene.environment === reflectionTarget?.texture) scene.environment = previousEnvironment;
      if (scene.background === background) scene.background = previousBackground;
      if (scene.fog === fog) scene.fog = previousFog;
      reflectionTarget?.dispose();
      key.shadow.dispose();
      petalMesh.dispose();
      for (const resource of [...geometries, ...materials, ...textures]) resource.dispose();
    }
  };
}

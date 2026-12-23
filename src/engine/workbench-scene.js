// 原创 3D「治愈手作工作台」环境场景（彻底取代原开源项目的空背景虚空）
// 包含：橡木纹理手作台面、奶油瓷砖后墙、左侧冰脆冰桶、右侧铜制热蜡锅与撒料玻璃罐，低面数满帧 60fps。
import * as THREE from 'three';

function makeWoodCounterTex(baseHex, grainHex) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 温暖橡木纹与木板拼缝
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.03) * 10 + Math.sin(y * 0.08) * 4;
    g.fillStyle = grainHex;
    g.globalAlpha = 0.06 + (Math.sin((y + wave) * 0.22) * 0.5 + 0.5) * 0.09;
    g.fillRect(0, y, 512, 2);
  }
  g.globalAlpha = 0.14;
  g.fillStyle = grainHex;
  for (let p = 128; p < 512; p += 128) g.fillRect(0, p, 512, 2);
  g.globalAlpha = 0.08;
  for (let i = 0; i < 320; i++) {
    g.fillRect(rnd() * 512, rnd() * 512, 24 + rnd() * 68, 1.5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1.6);
  return tex;
}

function makeTileWallTex(tileHex, groutHex) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, tileHex);
  bg.addColorStop(1, groutHex);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  const w = 64, h = 32;
  g.strokeStyle = groutHex;
  g.lineWidth = 2;
  for (let row = 0; row < 512 / h; row++) {
    const off = (row % 2) * (w / 2);
    for (let col = -1; col <= 512 / w; col++) {
      const x = col * w + off, y = row * h;
      g.fillStyle = tileHex;
      g.globalAlpha = 0.85 + ((row + col) % 3) * 0.04;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.globalAlpha = 0.5;
      g.strokeRect(x, y, w, h);
    }
  }
  // 温暖阳光斜射柔光斑
  g.globalAlpha = 1;
  const sun = g.createRadialGradient(140, 120, 20, 140, 120, 320);
  sun.addColorStop(0, 'rgba(255,250,235,0.45)');
  sun.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.8);
  return tex;
}

const STUDIO_PALETTES = {
  wood:   { wood: '#dfbe96', grain: '#8a5933', tile: '#fff8ee', grout: '#ead8c4', wax: 0xffa69e },
  berry:  { wood: '#ecd1d8', grain: '#b07285', tile: '#fff4f7', grout: '#f0d5df', wax: 0xff8fab },
  matcha: { wood: '#d9d8be', grain: '#7b8c6b', tile: '#f4fbf5', grout: '#d2e5d7', wax: 0x95d5b2 },
};

export function createWorkbenchEnvironment(scene) {
  const root = new THREE.Group();
  root.name = 'ArtisanWorkbench';

  // 1. 3D 实木手作台面（承接真实柔影，彻底告别悬浮圆盘感）
  const counterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.02,
  });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 11), counterMat);
  counter.position.set(0, -0.33, -0.4);
  counter.receiveShadow = true;
  root.add(counter);

  // 台面前缘倒角木条
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.14, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xc29364, roughness: 0.55 })
  );
  trim.position.set(0, -0.1, 5.1);
  root.add(trim);

  // 2. 3D 奶油瓷砖后墙与木质置物搁板
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 10), wallMat);
  wall.position.set(0, 3.8, -4.6);
  root.add(wall);

  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xc8986b, roughness: 0.6 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.9), shelfMat);
  shelf.position.set(0, 2.35, -4.15);
  shelf.castShadow = true;
  root.add(shelf);

  // 3. 左侧道具：冰脆小冰桶（冰镇模式会泛起冷白霜光）
  const iceGroup = new THREE.Group();
  iceGroup.position.set(-2.95, -0.08, -1.75);
  const bucketMat = new THREE.MeshStandardMaterial({ color: 0xdaf0ff, roughness: 0.25, metalness: 0.08 });
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.68, 20), bucketMat);
  bucket.position.y = 0.34;
  bucket.castShadow = true;
  bucket.receiveShadow = true;
  iceGroup.add(bucket);

  const cubeMat = new THREE.MeshStandardMaterial({ color: 0xf0faff, roughness: 0.12, metalness: 0.05 });
  for (const [cx, cy, cz, rot] of [[-0.18, 0.68, 0.08, 0.4], [0.16, 0.72, -0.05, 1.1], [0.0, 0.66, 0.2, 0.8]]) {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), cubeMat);
    cube.position.set(cx, cy, cz);
    cube.rotation.set(rot, rot * 0.7, rot * 0.5);
    iceGroup.add(cube);
  }
  root.add(iceGroup);

  // 4. 右侧道具：铜制热蜡锅 + 木柄蘸勺
  const potGroup = new THREE.Group();
  potGroup.position.set(2.95, -0.08, -1.75);
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd68452, roughness: 0.32, metalness: 0.52 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 0.58, 22), copperMat);
  pot.position.y = 0.29;
  pot.castShadow = true;
  pot.receiveShadow = true;
  potGroup.add(pot);

  const waxMat = new THREE.MeshStandardMaterial({ color: 0xffa69e, roughness: 0.18, emissive: 0x441810, emissiveIntensity: 0.2 });
  const moltenWax = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), waxMat);
  moltenWax.position.y = 0.54;
  potGroup.add(moltenWax);

  const spoon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.95, 10),
    new THREE.MeshStandardMaterial({ color: 0x9c683d, roughness: 0.7 })
  );
  spoon.position.set(0.35, 0.78, -0.1);
  spoon.rotation.z = -0.55;
  potGroup.add(spoon);
  root.add(potGroup);

  // 5. 后方小玻璃撒料罐（增添手作工坊细节）
  const jarColors = [0xffb5c5, 0xffe08a, 0xa8e6cf];
  jarColors.forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.42, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.05 })
    );
    jar.position.set(-1.7 + i * 0.56, 2.62, -4.05);
    root.add(jar);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: 0xb88656, roughness: 0.65 })
    );
    lid.position.set(-1.7 + i * 0.56, 2.86, -4.05);
    root.add(lid);
  });

  scene.add(root);

  let curTex = { wood: null, tile: null };
  function setTheme(themeId = 'wood') {
    const pal = STUDIO_PALETTES[themeId] || STUDIO_PALETTES.wood;
    if (curTex.wood) curTex.wood.dispose();
    if (curTex.tile) curTex.tile.dispose();
    curTex.wood = makeWoodCounterTex(pal.wood, pal.grain);
    curTex.tile = makeTileWallTex(pal.tile, pal.grout);
    counterMat.map = curTex.wood;
    counterMat.needsUpdate = true;
    wallMat.map = curTex.tile;
    wallMat.needsUpdate = true;
    waxMat.color.setHex(pal.wax);
  }

  function setTempAtmosphere(mode) {
    waxMat.emissiveIntensity = mode === 'warm' ? 0.55 : 0.16;
    bucketMat.color.setHex(mode === 'chilled' ? 0xbce6ff : 0xe3f2fd);
  }

  setTheme('wood');
  return { root, setTheme, setTempAtmosphere };
}

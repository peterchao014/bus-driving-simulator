/* ============================================================
   5. 车厢（3.0m 宽）
   ============================================================ */
const bus = new THREE.Group();
scene.add(bus);

const wheelSpin = new THREE.Group();
const doorLeaves = [];
const wiperPivots = [];

const BUS_W = 3.0;
const BUS_HW = 1.5;
const DOOR_A = -4.85, DOOR_B = -2.95;

(function buildCockpit(){
  const M = {
    wall:   lam({ color: 0xd4dae1 }),
    wall2:  lam({ color: 0xc2cad3 }),
    ceil:   lam({ color: 0xe3e7eb }),
    dash:   lam({ color: 0x252b33 }),
    dash2:  lam({ color: 0x38424d }),
    dash3:  lam({ color: 0x1b2027 }),
    floor:  lam({ color: 0x3d444c }),
    dark:   lam({ color: 0x14181d }),
    wheelR: lam({ color: 0x2b3238 }),
    chrome: lam({ color: 0xb3bfca }),
    glass:  new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.07, depthWrite: false }),
    screen: new THREE.MeshBasicMaterial({ color: 0x2f7fa6 }),
    screen2: new THREE.MeshBasicMaterial({ color: 0x63cdea }),
    light:  new THREE.MeshBasicMaterial({ color: 0xfdf6e0 }),
    doorGlass: new THREE.MeshBasicMaterial({ color: 0x86b3cc, transparent: true, opacity: 0.55 }),
    trim:   lam({ color: 0x9aa6b2 }),
  };
  const box = (mat, w, h, d, x, y, z, parent) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); (parent || bus).add(m); return m;
  };

  /* 底板 / 车顶 / 后壁 */
  box(M.floor, BUS_W, 0.10, 11.2, 0, 0.55, 0);
  box(M.ceil, BUS_W, 0.10, 11.2, 0, 2.93, 0);
  box(M.wall, BUS_W, 2.4, 0.10, 0, 1.62, 5.55);

  /* 左墙 */
  box(M.wall, 0.10, 0.95, 11.2, -BUS_HW, 1.06, 0);
  box(M.wall2, 0.10, 0.50, 11.2, -BUS_HW, 2.70, 0);

  /* 右墙：留出车门洞 */
  box(M.wall, 0.10, 0.95, 0.75, BUS_HW, 1.06, (DOOR_A - 5.6) / 2);
  box(M.wall, 0.10, 0.95, 8.55, BUS_HW, 1.06, (DOOR_B + 5.6) / 2);
  box(M.wall2, 0.10, 0.50, 11.2, BUS_HW, 2.70, 0);

  /* 窗横档 */
  for (const sx of [-1, 1]){
    box(M.trim, 0.12, 0.10, 11.2, sx * BUS_HW, 1.52, 0);
    box(M.trim, 0.12, 0.10, 11.2, sx * BUS_HW, 2.46, 0);
  }

  /* 前脸 + 仪表台 */
  box(M.dash, 2.95, 0.42, 0.70, 0, 0.76, -5.02);
  box(M.dash2, 2.95, 0.09, 0.80, 0, 1.00, -4.98);
  box(M.dash, 2.95, 0.45, 0.10, 0, 0.78, -5.45);

  /* 挡风玻璃 */
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 1.86), M.glass);
  glass.position.set(0, 1.96, -5.40); bus.add(glass);
  box(M.wall2, 0.26, 1.96, 0.11, -1.42, 1.96, -5.34);
  box(M.wall2, 0.26, 1.96, 0.11,  1.42, 1.96, -5.34);
  box(M.trim, 0.30, 0.10, 0.14, -1.42, 2.90, -5.34);
  box(M.trim, 0.30, 0.10, 0.14,  1.42, 2.90, -5.34);
  box(M.wall2, BUS_W, 0.14, 0.22, 0, 2.92, -5.40);
  box(M.wall2, BUS_W, 0.10, 0.22, 0, 1.02, -5.40);

  /* 雨刮 */
  for (const [px, len, phase] of [[-0.80, 1.02, 0], [0.30, 0.88, 0.35]]){
    const pivot = new THREE.Group();
    pivot.position.set(px, 1.08, -5.44);
    bus.add(pivot);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(len, 0.030, 0.030), M.dark);
    arm.position.x = len / 2;
    pivot.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(len * 0.92, 0.05, 0.02), lam({ color: 0x0d1013 }));
    blade.position.set(len * 0.52, -0.030, 0.02);
    pivot.add(blade);
    pivot.rotation.z = 0.06;
    wiperPivots.push({ obj: pivot, phase });
  }

  /* 遮阳板 */
  const visor = box(M.dash2, 0.94, 0.18, 0.05, -0.74, 2.76, -5.18);
  visor.rotation.x = -0.14;

  /* 方向盘 */
  const tilt = new THREE.Group();
  tilt.position.set(-0.66, 1.24, -4.56);
  tilt.rotation.x = -0.30;
  tilt.scale.set(0.98, 0.98, 1);
  tilt.add(wheelSpin);
  bus.add(tilt);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.033, 8, 30), M.wheelR);
  wheelSpin.add(rim);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.012, 6, 30), M.chrome);
  rimRing.position.z = 0.012; wheelSpin.add(rimRing);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 14), M.dash2);
  hub.rotation.x = Math.PI / 2; wheelSpin.add(hub);
  const spokeGeo = new THREE.BoxGeometry(0.048, 0.19, 0.035);
  for (const ang of [Math.PI / 2, Math.PI / 2 + 2.094, Math.PI / 2 + 4.188]){
    const s = new THREE.Mesh(spokeGeo, M.wheelR);
    s.rotation.z = ang - Math.PI / 2;
    s.position.set(Math.cos(ang) * 0.115, Math.sin(ang) * 0.115, 0);
    wheelSpin.add(s);
  }

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.5, 10), M.dash2);
  col.rotation.x = Math.PI / 2 + 0.3;
  col.position.set(-0.66, 1.05, -4.87);
  bus.add(col);

  /* 仪表罩 + 屏 */
  const hood = box(M.dash3, 0.62, 0.12, 0.34, -0.48, 1.10, -4.92);
  hood.rotation.x = -0.2;
  const instScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.19), M.screen);
  instScreen.position.set(-0.48, 1.03, -4.78); instScreen.rotation.x = -0.2;
  bus.add(instScreen);
  const instGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.03), M.screen2);
  instGlow.position.set(-0.48, 1.02, -4.77); instGlow.rotation.x = -0.2;
  bus.add(instGlow);

  /* 售票机 */
  box(M.dash2, 0.42, 0.66, 0.34, 0.75, 1.15, -4.86);
  box(M.screen2, 0.26, 0.17, 0.02, 0.75, 1.30, -4.68);
  box(M.dash3, 0.30, 0.12, 0.06, 0.75, 1.02, -4.66);

  /* 扶手立柱 */
  for (const z of [-4.5, -2.9, -1.3, 0.3]){
    for (const x of [-1.14, 1.14]){
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 2.3, 8), M.chrome);
      p.position.set(x, 1.72, z); bus.add(p);
    }
  }

  /* 顶灯 */
  for (const z of [-3.4, -0.8, 1.8, 4.2]){
    box(M.light, 1.9, 0.05, 0.16, 0, 2.86, z);
    box(M.trim, 2.0, 0.03, 0.24, 0, 2.89, z);
  }

  /* 车门（两叶横移滑开） */
  const leafW = (DOOR_B - DOOR_A) / 2;
  for (const [hinge, dir] of [[DOOR_A, 1], [DOOR_B, -1]]){
    const pivot = new THREE.Group();
    pivot.position.set(BUS_HW - 0.085, 1.52, hinge);
    bus.add(pivot);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, leafW), lam({ color: 0xcdd6de }));
    leaf.position.set(0, 0, dir * leafW / 2);
    pivot.add(leaf);
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(leafW * 0.7, 1.14), M.doorGlass);
    dg.rotation.y = -Math.PI / 2;
    dg.position.set(-0.032, 0.20, dir * leafW / 2);
    pivot.add(dg);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, leafW * 0.8), M.trim);
    bar.position.set(-0.042, -0.52, dir * leafW / 2);
    pivot.add(bar);
    doorLeaves.push({ pivot, dir, hinge, leafW });
  }

  /* 后视镜 */
  box(lam({ color: 0xb7c2cd }), 0.05, 0.05, 0.26, -1.50, 1.92, -5.28);
  const mir = box(lam({ color: 0x9fb6c9 }), 0.05, 0.30, 0.14, -1.64, 1.88, -5.44);
  mir.rotation.y = 0.30;

  /* 司机座椅 */
  box(M.dash3, 0.56, 0.10, 0.52, -0.66, 0.95, -2.35);
  box(M.dash3, 0.10, 0.72, 0.52, -0.95, 1.42, -2.60);
})();

camera.position.set(-0.62, 1.72, -3.02);
camera.rotation.set(-0.055, 0, 0);
bus.add(camera);

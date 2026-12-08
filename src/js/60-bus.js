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
  box(M.ceil, BUS_W, 0.10, 11.2, 0, 3.12, 0);
  box(M.wall, BUS_W, 2.6, 0.10, 0, 1.72, 5.55);

  /* 左墙 */
  box(M.wall, 0.10, 0.95, 11.2, -BUS_HW, 1.06, 0);
  box(M.wall2, 0.10, 0.58, 11.2, -BUS_HW, 2.85, 0);

  /* 右墙：留出车门洞 */
  box(M.wall, 0.10, 0.95, 0.75, BUS_HW, 1.06, (DOOR_A - 5.6) / 2);
  box(M.wall, 0.10, 0.95, 8.55, BUS_HW, 1.06, (DOOR_B + 5.6) / 2);
  box(M.wall2, 0.10, 0.58, 11.2, BUS_HW, 2.85, 0);

  /* 窗横档 */
  for (const sx of [-1, 1]){
    box(M.trim, 0.12, 0.10, 11.2, sx * BUS_HW, 1.52, 0);
    box(M.trim, 0.12, 0.10, 11.2, sx * BUS_HW, 2.56, 0);
  }

  /* 前脸 + 仪表台 */
  box(M.dash, 2.95, 0.42, 0.70, 0, 0.76, -5.02);
  box(M.dash2, 2.95, 0.09, 0.80, 0, 1.00, -4.98);
  box(M.dash, 2.95, 0.45, 0.10, 0, 0.78, -5.45);

  /* 挡风玻璃 */
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 2.03), M.glass);
  glass.position.set(0, 2.01, -5.40); bus.add(glass);
  box(M.wall2, 0.26, 2.05, 0.11, -1.42, 2.01, -5.34);
  box(M.wall2, 0.26, 2.05, 0.11,  1.42, 2.01, -5.34);
  box(M.trim, 0.30, 0.10, 0.14, -1.42, 3.06, -5.34);
  box(M.trim, 0.30, 0.10, 0.14,  1.42, 3.06, -5.34);
  box(M.wall2, BUS_W, 0.14, 0.22, 0, 3.10, -5.40);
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
  const visor = box(M.dash2, 0.94, 0.18, 0.05, -0.74, 2.94, -5.18);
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
    box(M.light, 1.9, 0.05, 0.16, 0, 3.05, z);
    box(M.trim, 2.0, 0.03, 0.24, 0, 3.08, z);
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

  /* ---------------- 司机座椅（正对挡风玻璃，正位于玩家座位下方） ---------------- */
  const seatM = lam({ color: 0x223040 });
  const seatM2 = lam({ color: 0x2d3d4e });
  const armM = lam({ color: 0x1a2028 });
  const SX = -0.62, SZ = -3.38;                              // 与相机同一水平位置
  box(armM, 0.36, 0.34, 0.36, SX, 0.76, SZ);                 // 座底立柱
  box(armM, 0.64, 0.08, 0.62, SX, 0.94, SZ);                 // 滑轨底座
  box(seatM, 0.58, 0.13, 0.56, SX, 1.03, SZ);                // 坐垫（朝前）
  box(seatM2, 0.09, 0.12, 0.54, SX - 0.30, 1.07, SZ);        // 坐垫侧翼左
  box(seatM2, 0.09, 0.12, 0.54, SX + 0.30, 1.07, SZ);        // 坐垫侧翼右
  /* 靠背压到眼位以下，回头时才不会糊住整个画面 */
  const backrest = box(seatM, 0.56, 0.50, 0.17, SX, 1.31, SZ + 0.30);
  backrest.rotation.x = -0.11;                                // 靠背稍向后仰
  box(seatM2, 0.14, 0.42, 0.13, SX - 0.26, 1.28, SZ + 0.29);  // 靠背侧翼左
  box(seatM2, 0.14, 0.42, 0.13, SX + 0.26, 1.28, SZ + 0.29);  // 靠背侧翼右
  for (const x of [SX - 0.32, SX + 0.32]){                    // 左右扶手
    box(armM, 0.09, 0.06, 0.34, x, 1.20, SZ + 0.12);
    box(armM, 0.09, 0.16, 0.05, x, 1.12, SZ + 0.26);
  }

  /* ---------------- 仪表台细节：出风口 / 按键 / 小屏 / 杯架 ---------------- */
  for (const x of [-0.10, 0.30, 0.70]){
    box(M.dash3, 0.16, 0.09, 0.05, x, 1.02, -4.66, bus).rotation.x = -0.2;
  }
  for (let i = 0; i < 6; i++){
    const b = box(M.dash3, 0.10, 0.05, 0.03, -1.20 + i * 0.12, 0.86, -4.70);
    b.rotation.x = -0.06;
    if (i % 3 === 0){
      const led = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x35d17a : 0xf0b040 }));
      led.position.set(-1.20 + i * 0.12, 0.885, -4.685);
      bus.add(led);
    }
  }
  box(M.dash2, 0.26, 0.18, 0.05, 0.38, 0.88, -4.70);        // 小控制盒
  const cupholder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.09, 12), M.dash3);
  cupholder.position.set(1.02, 1.03, -4.62); bus.add(cupholder);

  /* ---------------- 侧窗玻璃 + 窗框立柱 ---------------- */
  const sideGlass = new THREE.MeshBasicMaterial({ color: 0xd6ecff, transparent: true, opacity: 0.10, depthWrite: false });
  for (const sx of [-1, 1]){
    for (const [z0, z1] of [[-5.30, -3.10], [-2.60, 5.30]]){
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, 0.90), sideGlass);
      pane.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      pane.position.set(sx * (BUS_HW + 0.01), 1.99, (z0 + z1) / 2);
      bus.add(pane);
      for (const z of [z0, z1]){
        box(M.trim, 0.09, 0.96, 0.09, sx * BUS_HW, 1.99, z);
      }
    }
  }

  /* ---------------- 车厢内顶部扶手杆 + 吊环 ---------------- */
  const railM = lam({ color: 0xc9d3dd });
  for (const sx of [-0.86, 0.86]){
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 10.4, 8), railM);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 2.70, 0.0); bus.add(rail);
    for (const z of [-4.0, -2.2, -0.4, 1.4, 3.2, 4.9]){
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 12), armM);
      strap.position.set(sx, 2.58, z); bus.add(strap);
      const hang = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.05), armM);
      hang.position.set(sx, 2.63, z); bus.add(hang);
    }
  }
  for (const z of [-5.0, -2.8, 0.2, 3.0, 5.2]){                // 顶部到侧墙的连接杆
    for (const sx of [-1, 1]){
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 6), railM);
      strut.rotation.z = Math.PI / 2;
      strut.position.set(sx * 1.22, 2.80, z); bus.add(strut);
    }
  }

  /* ---------------- 乘客座椅（左侧整排，右侧避开门区） ---------------- */
  const pSeat = lam({ color: 0x46718c });
  const pSeat2 = lam({ color: 0x35576b });
  const seatAt = (x, z, faceSign) => {
    /* 不锈钢支腿 */
    for (const dz of [-0.17, 0.17]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.40, 6), armM);
      leg.position.set(x + faceSign * 0.04, 0.80, z + dz); bus.add(leg);
    }
    box(armM, 0.48, 0.05, 0.52, x, 0.98, z);                     // 座框
    box(pSeat, 0.48, 0.13, 0.54, x, 1.04, z);                    // 坐垫
    box(pSeat, 0.06, 0.13, 0.54, x - faceSign * 0.21, 1.00, z);  // 坐垫前沿
    const bk = box(pSeat2, 0.13, 0.62, 0.52, x - faceSign * 0.24, 1.34, z);
    bk.rotation.z = -faceSign * 0.13;                            // 靠背微后仰
    const hr = box(pSeat2, 0.12, 0.18, 0.32, x - faceSign * 0.27, 1.70, z);
    hr.rotation.z = -faceSign * 0.13;                            // 头枕
    box(armM, 0.06, 0.05, 0.54, x + faceSign * 0.22, 1.12, z);   // 靠墙扶手条
  };
  for (const z of [-0.10, 1.10, 2.30, 3.50, 4.70]) seatAt(-1.16, z, 1);
  for (const z of [-0.10, 1.10, 2.30, 3.50, 4.70]) seatAt(1.16, z, -1);
})();


/* ============================================================
   后视镜：车外左右盲区镜 + 车内实时反射镜（渲染目标）
   ============================================================ */
const MIRROR = (function(){
  const mirrorFrame = lam({ color: 0x1c2127 });
  const armMat = lam({ color: 0x2a323a });

  /* --- 车外两侧后视镜 --- */
  for (const sx of [-1, 1]){
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.055), armMat);
    arm.position.set(sx * 1.63, 2.02, -5.30); bus.add(arm);
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.055), armMat);
    arm2.position.set(sx * 1.76, 1.95, -5.30); bus.add(arm2);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.24), mirrorFrame);
    housing.position.set(sx * 1.79, 1.86, -5.29);
    housing.rotation.y = sx * 0.22;
    bus.add(housing);
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xa9c2d6 });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.38), glassMat);
    gl.rotation.y = sx > 0 ? -Math.PI / 2 - sx * 0.22 : Math.PI / 2 - sx * 0.22;
    gl.position.set(sx * (1.79 - 0.05), 1.86, -5.29);
    bus.add(gl);
  }

  /* --- 车内后视镜：低分辨率离屏渲染，每 2 帧刷新一次 --- */
  const rt = new THREE.WebGLRenderTarget(256, 128, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const rearCam = new THREE.PerspectiveCamera(56, 2.0, 0.3, 700);
  rearCam.position.set(0, 2.34, 6.10);
  rearCam.rotation.y = Math.PI;              // 朝车尾方向看
  bus.add(rearCam);

  const group = new THREE.Group();
  group.position.set(0.55, 2.34, -5.10);
  bus.add(group);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.06), mirrorFrame);
  group.add(frame);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.09), armMat);
  brim.position.y = 0.21; group.add(brim);
  const mirrorMat = new THREE.MeshBasicMaterial({ map: rt.texture });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.34), mirrorMat);
  glass.position.z = 0.033;
  group.add(glass);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.62, 6), armMat);
  stem.position.set(0, 0.44, -0.03); stem.rotation.x = 0.16; group.add(stem);
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), armMat);
  mount.position.set(0, 0.74, -0.05); group.add(mount);

  let tick = 0;
  return {
    update(renderer){
      tick++;
      if (tick % 2) return;                  // 隔帧刷新，省一半开销
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(scene, rearCam);
      renderer.setRenderTarget(prev);
    }
  };
})();

camera.position.set(-0.62, 1.74, -3.38);
camera.rotation.set(-0.055, 0, 0);
bus.add(camera);

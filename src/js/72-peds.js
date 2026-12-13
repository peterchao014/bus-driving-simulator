/* ============================================================
   6.6 人行道行人：沿人行道行走，被车撞倒 → 躺一会 → 起身回到人行道
   ============================================================ */
const PED_N = 32;
const PED_SW_OFF = RW + WALK_W / 2;   // 人行道中心线（距路中心 10.2 米）
const PED_LIE_T = 3.2;                // 倒地停留
const PED_RAISE_T = 0.75;             // 起身
const PED_FALL_T = 0.34;              // 倒下
const PED_SCALE = 1.333;              // 整体缩放（约 2.16 米高）

const PED_GEO = {
  leg: new THREE.BoxGeometry(0.15, 0.70, 0.17).translate(0, -0.35, 0),
  arm: new THREE.BoxGeometry(0.11, 0.58, 0.13).translate(0, -0.29, 0),
  torso: new THREE.BoxGeometry(0.42, 0.62, 0.24),
  hip: new THREE.BoxGeometry(0.40, 0.20, 0.22),
  head: new THREE.SphereGeometry(0.135, 10, 8),
  hair: new THREE.SphereGeometry(0.142, 10, 6),
};
const PED_SHIRT = [0x3f6fb0, 0xc4553f, 0x4f8f5e, 0xd9a93c, 0x8a6fc0, 0x2f8f95, 0xd3d8dd, 0x55606b];
const PED_PANTS = [0x2b3038, 0x3c4550, 0x55432f, 0x22324a];
const PED_MATS = {
  shirt: PED_SHIRT.map(c => lam({ color: c })),
  pants: PED_PANTS.map(c => lam({ color: c })),
  skin: lam({ color: 0xd8b08c }),
  hair: lam({ color: 0x241f1d }),
  shoe: lam({ color: 0x1d2126 }),
};

function makePed(i){
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';
  const shirt = PED_MATS.shirt[i % PED_MATS.shirt.length];
  const pants = PED_MATS.pants[i % PED_MATS.pants.length];

  const torso = new THREE.Mesh(PED_GEO.torso, shirt);
  torso.position.y = 1.04; g.add(torso);
  const hip = new THREE.Mesh(PED_GEO.hip, pants);
  hip.position.y = 0.74; g.add(hip);
  const neck = new THREE.Mesh(PED_GEO.arm, PED_MATS.skin);
  neck.scale.set(0.6, 0.14, 0.7); neck.position.y = 1.36; g.add(neck);
  const head = new THREE.Mesh(PED_GEO.head, PED_MATS.skin);
  head.position.y = 1.50; g.add(head);
  const hair = new THREE.Mesh(PED_GEO.hair, PED_MATS.hair);
  hair.scale.set(1, 0.72, 1); hair.position.y = 1.55; g.add(hair);

  const legL = new THREE.Mesh(PED_GEO.leg, pants);
  legL.position.set(-0.11, 0.74, 0); g.add(legL);
  const legR = new THREE.Mesh(PED_GEO.leg, pants);
  legR.position.set(0.11, 0.74, 0); g.add(legR);
  /* 鞋跟着腿一起动，倒地时不会浮在半空 */
  const shoeL = new THREE.Mesh(PED_GEO.hip, PED_MATS.shoe);
  shoeL.scale.set(0.40, 0.50, 0.92); shoeL.position.set(0, -0.66, -0.02); legL.add(shoeL);
  const shoeR = new THREE.Mesh(PED_GEO.hip, PED_MATS.shoe);
  shoeR.scale.set(0.40, 0.50, 0.92); shoeR.position.set(0, -0.66, -0.02); legR.add(shoeR);

  const armL = new THREE.Mesh(PED_GEO.arm, shirt);
  armL.position.set(-0.255, 1.31, 0); g.add(armL);
  const armR = new THREE.Mesh(PED_GEO.arm, shirt);
  armR.position.set(0.255, 1.31, 0); g.add(armR);

  g.scale.setScalar(PED_SCALE);
  return { group: g, legL, legR, armL, armR, shoeL, shoeR, head };
}

const peds = [];

/* 地面高度：人行道是 0.14 的台面，马路/草地贴地 */
function pedGroundY(x, z){
  const dx = Math.abs(x - Math.round(x / GRID) * GRID);
  const dz = Math.abs(z - Math.round(z / GRID) * GRID);
  const d = Math.min(dx, dz);
  return (d > RW - 0.15 && d < RW + WALK_W + 0.1) ? 0.14 : 0.04;
}

/* 离得最近的一条人行道（只用于“回到人行道”） */
function pedNearestLane(x, z){
  const kx = Math.round(x / GRID) * GRID, kz = Math.round(z / GRID) * GRID;
  const dx = x - kx, dz = z - kz;
  if (Math.abs(dx) <= Math.abs(dz)) return { axis: 'z', line: kx, side: dx >= 0 ? 1 : -1 };
  return { axis: 'x', line: kz, side: dz >= 0 ? 1 : -1 };
}

function pedYaw(dx, dz){
  return Math.atan2(-dx, -dz);
}

/* 沿当前人行道的实际坐标 */
function pedApply(p){
  const lat = p.side * PED_SW_OFF + p.off;
  if (p.axis === 'z'){ p.x = p.line + lat; p.z = p.along; }
  else { p.z = p.line + lat; p.x = p.along; }
}

/* 在玩家附近的某条人行道上投放一个行人 */
function pedSpawn(p){
  const bx = bus.position.x, bz = bus.position.z;
  const axis = Math.random() < 0.5 ? 'z' : 'x';
  const k0 = Math.round((axis === 'z' ? bx : bz) / GRID);
  const r = Math.random();
  const line = (k0 + (r < 0.7 ? 0 : (r < 0.85 ? -1 : 1))) * GRID;
  const side = Math.random() < 0.5 ? 1 : -1;
  let along = (axis === 'z' ? bz : bx) + (Math.random() * 2 - 1) * 135;
  const cross = Math.round(along / GRID) * GRID;
  if (Math.abs(along - cross) < 16) along = cross + (along >= cross ? 16 : -16);

  p.axis = axis; p.line = line; p.side = side; p.along = along;
  p.off = (Math.random() * 2 - 1) * 0.55;
  p.dir = Math.random() < 0.5 ? 1 : -1;
  p.speed = 1.15 + Math.random() * 0.5;
  p.phase = Math.random() * 6.28;
  p.state = 'walk'; p.t = 0; p.tilt = 0; p.hitCool = 0; p.turnCool = 0;
  pedApply(p);
  p.yaw = p.axis === 'z' ? (p.dir > 0 ? Math.PI : 0) : (p.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
  p.group.rotation.x = 0;
  p.group.visible = true;

  /* 别贴在车头生成 */
  const ddx = p.x - bx, ddz = p.z - bz;
  if (ddx * ddx + ddz * ddz < 16 * 16) pedSpawn(p);
}

function initPeds(){
  for (let i = 0; i < PED_N; i++){
    const m = makePed(i);
    scene.add(m.group);
    const p = { group: m.group, legL: m.legL, legR: m.legR, armL: m.armL, armR: m.armR,
                shoeL: m.shoeL, shoeR: m.shoeR, head: m.head,
                x: 0, z: 0, yaw: 0, swing: 0, crumple: 0 };
    peds.push(p);
    pedSpawn(p);
  }
}

/* 撞到行人判定：用公交车外壳的局部坐标 */
function pedHit(p){
  if (p.state !== 'walk' && p.state !== 'return') return;
  if (p.hitCool > 0) return;
  if (Math.abs(state.v) < 1.4) return;
  const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
  const rx = -fz, rz = fx;
  const relx = p.x - bus.position.x, relz = p.z - bus.position.z;
  const along = relx * fx + relz * fz;
  const lat = relx * rx + relz * rz;
  const pr = 0.34 * PED_SCALE;          // 行人体宽半径
  if (Math.abs(along) > BUS_HALF_L + pr || Math.abs(lat) > BUS_SHELL_R + pr) return;

  const s = Math.sign(state.v);
  p.x += fx * s * 0.85;                 // 被撞飞一点，别卡在车底下
  p.z += fz * s * 0.85;
  p.state = 'fall'; p.t = 0; p.tilt = 0;
  p.yaw = pedYaw(fx * s, fz * s);
  p.swing = 0;
}

function updatePeds(dt){
  const bx = bus.position.x, bz = bus.position.z;
  for (const p of peds){
    if (p.hitCool > 0) p.hitCool -= dt;
    if (p.turnCool > 0) p.turnCool -= dt;

    /* ---------- 行走 ---------- */
    if (p.state === 'walk'){
      p.along += p.dir * p.speed * dt;
      const next = p.dir > 0 ? Math.ceil(p.along / GRID) * GRID : Math.floor(p.along / GRID) * GRID;
      if (p.turnCool <= 0 && Math.abs(next - p.along) <= PED_SW_OFF){
        p.along = next - p.dir * PED_SW_OFF;     // 停在路口缘石的内角上
        if (Math.random() < 0.62){
          /* 拐弯：换到与这条路垂直的那条路的人行道 */
          const sA = p.side, dd = p.dir;
          const lateral = p.line + sA * PED_SW_OFF + p.off;
          p.axis = p.axis === 'z' ? 'x' : 'z';
          p.line = next;
          p.along = lateral;                     // 垂直于原路的那条坐标（x/z 互换）
          p.side = -dd;                          // 站在新路的哪一侧
          p.dir = sA;                            // 朝路口外侧走
        } else {
          p.dir = -p.dir;                        // 或者掉头
        }
        p.turnCool = 1.2;
      }
      pedApply(p);
      p.yaw = p.axis === 'z' ? (p.dir > 0 ? Math.PI : 0) : (p.dir > 0 ? -Math.PI / 2 : Math.PI / 2);

    /* ---------- 走回人行道 ---------- */
    } else if (p.state === 'return'){
      const L = pedNearestLane(p.x, p.z);
      const tx = L.axis === 'z' ? L.line + L.side * PED_SW_OFF : p.x;
      const tz = L.axis === 'z' ? p.z : L.line + L.side * PED_SW_OFF;
      let dx = tx - p.x, dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.55){
        p.axis = L.axis; p.line = L.line; p.side = L.side;
        p.along = L.axis === 'z' ? p.z : p.x;
        p.off = 0; p.dir = Math.random() < 0.5 ? 1 : -1;
        p.state = 'walk';
        pedApply(p);
        p.yaw = p.axis === 'z' ? (p.dir > 0 ? Math.PI : 0) : (p.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      } else {
        dx /= d; dz /= d;
        p.x += dx * 1.65 * dt; p.z += dz * 1.65 * dt;
        p.yaw = pedYaw(dx, dz);
      }

    /* ---------- 倒下 ---------- */
    } else if (p.state === 'fall'){
      p.t += dt;
      const k = Math.min(1, p.t / PED_FALL_T);
      p.tilt = -(Math.PI / 2) * (1 - Math.pow(1 - k, 3));
      p.crumple = k;
      if (k >= 1){ p.state = 'down'; p.t = 0; p.tilt = -Math.PI / 2; }

    /* ---------- 躺着 ---------- */
    } else if (p.state === 'down'){
      p.t += dt;
      p.tilt = -Math.PI / 2;
      p.crumple = 1;
      if (p.t > PED_LIE_T){ p.state = 'rise'; p.t = 0; }

    /* ---------- 起身 ---------- */
    } else if (p.state === 'rise'){
      p.t += dt;
      const k = Math.min(1, p.t / PED_RAISE_T);
      p.tilt = -(Math.PI / 2) * (1 - k * k);
      p.crumple = 1 - k;
      if (k >= 1){ p.tilt = 0; p.crumple = 0; p.state = 'return'; p.hitCool = 0.8; }
    }

    /* ---------- 摆腿 + 落位 ---------- */
    const walking = (p.state === 'walk' || p.state === 'return');
    const amp = walking ? (p.state === 'walk' ? 1 : 0.8) : 0;
    p.phase += dt * (walking ? 5.2 : 0);
    const target = Math.sin(p.phase) * 0.55 * amp;
    p.swing += (target - p.swing) * Math.min(1, dt * 12);
    const cr = clamp(p.crumple, 0, 1), wk = 1 - cr;
    /* 走路摆动 ↔ 倒地后蜷曲，两套姿势按 crumple 混合 */
    p.legL.rotation.x = p.swing * wk - cr * 0.34;
    p.legR.rotation.x = -p.swing * wk - cr * 0.14;
    p.legL.rotation.z = -cr * 0.52;
    p.legR.rotation.z = cr * 0.44;
    p.armL.rotation.x = -p.swing * 0.8 * wk - cr * 0.18;
    p.armR.rotation.x = p.swing * 0.8 * wk - cr * 0.10;
    p.armL.rotation.z = -cr * 0.95;
    p.armR.rotation.z = cr * 0.80;
    p.head.rotation.x = -cr * 0.16;
    p.head.rotation.y = cr * 0.55;

    const gy = pedGroundY(p.x, p.z);
    const bob = walking ? Math.abs(Math.sin(p.phase)) * 0.025 : 0;
    p.group.position.set(p.x, gy + bob + (p.tilt ? Math.abs(Math.sin(p.tilt)) * 0.15 * PED_SCALE : 0), p.z);
    p.group.rotation.y = p.yaw;
    p.group.rotation.x = p.tilt;

    /* ---------- 撞人判定 & 太远回收 ---------- */
    pedHit(p);
    const far = (p.x - bx) * (p.x - bx) + (p.z - bz) * (p.z - bz) > 210 * 210;
    if (far) pedSpawn(p);
  }
}
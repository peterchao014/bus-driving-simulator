/* ============================================================
   6.5 NPC 公交（右侧两车道同向 + 左侧一车道逆向）
   ============================================================ */
const npcBoxes = [];              // 每帧重建的 NPC 碰撞箱（世界 AABB）
const NPC_COUNT = 17;   // 约为上一版 2/3，避免路上一片车                 // 公交与小轿车混流，总量
const NPC_BUS_L = 11.2, NPC_BUS_HALF_L = 5.6, NPC_BUS_HALF_W = 1.55;
const NPC_CAR_L = 4.6,  NPC_CAR_HALF_L = 2.35, NPC_CAR_HALF_W = 0.95;
const NPC_LANE_RIGHT = 4.47;      // 各方向自己的那条行驶车道（右向量随方向翻转，所以同号）
const NPC_LANE_MID = 0.0;         // 中间车道：只作为避让/超车用
const NPC_LANE_OPP = 4.47;        // 逆向车用同一条逻辑车道（物理上落在黄线另一侧）

const npcWheelGeo = (() => {
  const g = new THREE.CylinderGeometry(0.56, 0.56, 0.36, 10);
  g.rotateZ(Math.PI / 2);
  return g;
})();
const npcWheelMat = lam({ color: 0x23282e });
const NPC_COLORS = [0x2f6fb8, 0xc4513f, 0x3f8a5c, 0xe0b13a, 0x6f5cc0, 0x2b8f9c];
const CAR_COLORS = [0xd8dde3, 0x2b2f36, 0xb03a2e, 0x1f4e8c, 0xe8e8ea, 0x8b939c,
                    0x3f6f4a, 0x9b6b34, 0x5a6470, 0xc9c2b4];

function makeNpcBus(ci){
  const g = new THREE.Group();
  const body = new THREE.Mesh(GEO.unitBox, lam({ color: NPC_COLORS[ci % NPC_COLORS.length] }));
  body.scale.set(3.0, 2.45, NPC_BUS_L); body.position.y = 1.72; g.add(body);

  const win = new THREE.Mesh(GEO.unitBox, MAT.glassDark);
  win.scale.set(3.02, 0.95, 9.4); win.position.y = 2.62; g.add(win);

  const fw = new THREE.Mesh(GEO.unitBox, MAT.glassDark);
  fw.scale.set(2.62, 1.05, 0.16); fw.position.set(0, 2.56, -5.48); g.add(fw);

  const roof = new THREE.Mesh(GEO.unitBox, MAT.roof);
  roof.scale.set(2.94, 0.16, 10.7); roof.position.y = 2.96; g.add(roof);

  for (const wx of [-1.42, 1.42]){
    for (const wz of [-3.6, 3.6]){
      const w = new THREE.Mesh(npcWheelGeo, npcWheelMat);
      w.position.set(wx, 0.56, wz); g.add(w);
    }
  }
  const tail = new THREE.Mesh(GEO.unitBox, new THREE.MeshBasicMaterial({ color: 0xff5544 }));
  tail.scale.set(2.4, 0.16, 0.1); tail.position.set(0, 1.0, 5.6); g.add(tail);
  const head = new THREE.Mesh(GEO.unitBox, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
  head.scale.set(2.4, 0.16, 0.1); head.position.set(0, 1.0, -5.6); g.add(head);
  return g;
}

/* 小轿车：低车身 + 玻璃舱 + 四轮 + 前后灯 */
function makeNpcCar(ci){
  const g = new THREE.Group();
  const bodyMat = lam({ color: CAR_COLORS[ci % CAR_COLORS.length] });
  const a = new THREE.Mesh(GEO.unitBox, bodyMat);
  a.scale.set(1.85, 0.64, 4.5); a.position.y = 0.64; g.add(a);

  const hood = new THREE.Mesh(GEO.unitBox, bodyMat);
  hood.scale.set(1.78, 0.20, 4.4); hood.position.y = 0.98; g.add(hood);

  const cabin = new THREE.Mesh(GEO.unitBox, MAT.glassDark);
  cabin.scale.set(1.72, 0.52, 2.32); cabin.position.set(0, 1.30, 0.22); g.add(cabin);

  const roof = new THREE.Mesh(GEO.unitBox, bodyMat);
  roof.scale.set(1.74, 0.09, 2.05); roof.position.set(0, 1.58, 0.22); g.add(roof);

  for (const wx of [-0.86, 0.86]){
    for (const wz of [-1.52, 1.52]){
      const w = new THREE.Mesh(npcCarWheelGeo, npcWheelMat);
      w.position.set(wx, 0.34, wz); g.add(w);
    }
  }
  const tail = new THREE.Mesh(GEO.unitBox, new THREE.MeshBasicMaterial({ color: 0xff4433 }));
  tail.scale.set(1.5, 0.14, 0.08); tail.position.set(0, 0.82, 2.26); g.add(tail);
  const head = new THREE.Mesh(GEO.unitBox, new THREE.MeshBasicMaterial({ color: 0xfff4d0 }));
  head.scale.set(1.5, 0.14, 0.08); head.position.set(0, 0.82, -2.26); g.add(head);
  return g;
}

const npcCarWheelGeo = (() => {
  const g = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 9);
  g.rotateZ(Math.PI / 2);
  return g;
})();
const npcCarWheelMat = lam({ color: 0x1b1f24 });

const npcs = [];

/* 依据方向与车道算出世界坐标 */
function npcApply(n){
  if (n.dz !== 0){
    n.wx = n.base - n.dz * n.laneNow;
    n.wz = n.along;
  } else {
    n.wx = n.along;
    n.wz = n.base + n.dx * n.laneNow;
  }
  n.group.position.set(n.wx, 0, n.wz);
  n.group.rotation.y = Math.atan2(-n.dx, -n.dz);
}

/* 玩家当前所在的那条主路：方向、中心线、以及玩家在车道上的偏移 */
function playerRoad(){
  const yaw = state.yaw;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const alongZ = Math.abs(fz) >= Math.abs(fx);
  const sgn = alongZ ? (fz >= 0 ? 1 : -1) : (fx >= 0 ? 1 : -1);
  const px = bus.position.x, pz = bus.position.z;
  const base = Math.round((alongZ ? px : pz) / GRID) * GRID;
  const laneNow = alongZ ? (base - px) * sgn : (pz - base) * sgn;
  return { alongZ, sgn, base, laneNow };
}

/* 在玩家附近重新放置一辆 NPC（相当一部分直接放在玩家自己的这条路上） */
function npcSpawn(n){
  const pr = playerRoad();
  const px = bus.position.x, pz = bus.position.z;

  /* 55% 直接投放到玩家正在跑的主路：多数是前方同向车辆，少数是对向车 */
  if (Math.random() < 0.40){
    const sameDir = Math.random() < 0.72;
    const dsign = sameDir ? pr.sgn : -pr.sgn;
    n.dx = pr.alongZ ? 0 : dsign;
    n.dz = pr.alongZ ? dsign : 0;
    n.base = pr.base;
    const dist = 32 + Math.random() * 130;
    n.along = (pr.alongZ ? pz : px) + pr.sgn * dist;
    /* 同向走正向那一车道，对向走黄线那侧的那一条（各自逻辑车道都是 4.47） */
    n.laneTarget = NPC_LANE_RIGHT;
    n.laneNow = NPC_LANE_RIGHT;
  } else {
    const alongZ = Math.random() < 0.5;
    const near = Math.round((alongZ ? px : pz) / GRID);
    const base = (near + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))) * GRID;

    const roadSgn = routeDirFor(alongZ, base);          // 该道路同向车流方向
    const sameDir = Math.random() < 0.62;               // 多数与道路同向
    const dsign = sameDir ? roadSgn : -roadSgn;
    n.dx = alongZ ? 0 : dsign;
    n.dz = alongZ ? dsign : 0;
    n.base = base;
    n.along = (alongZ ? pz : px) + (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 140);

    n.laneTarget = NPC_LANE_RIGHT;                    // 每条路只占自己那一条车道
    n.laneNow = NPC_LANE_RIGHT;
  }

  /* 车型：公交约三成，其余小轿车；尺寸与速度随车型变化 */
  n.type = Math.random() < 0.38 ? 'bus' : 'car';
  const isBus = n.type === 'bus';
  n.halfL = isBus ? NPC_BUS_HALF_L : NPC_CAR_HALF_L;
  n.halfW = isBus ? NPC_BUS_HALF_W : NPC_CAR_HALF_W;
  n.busMesh.visible = isBus;
  n.carMesh.visible = !isBus;
  n.cruise = isBus ? 11 + Math.random() * 4 : 16 + Math.random() * 8;   // 轿车跑得更快
  n.v = n.cruise;
  n.homeLane = NPC_LANE_RIGHT;
  n.revT = 0; n.cool = 0; n.clearT = 0; n.honkCool = 0; n.wasBlocking = false;
  n.passCool = 0; n.prevAlong = undefined;
  n.nextCross = n.along + (n.dz !== 0 ? n.dz : n.dx) * GRID;
  npcApply(n);
  n.group.visible = true;
}

function initTraffic(){
  for (let i = 0; i < NPC_COUNT; i++){
    const holder = new THREE.Group();
    const busMesh = makeNpcBus(i);
    const carMesh = makeNpcCar(i);
    holder.add(busMesh); holder.add(carMesh);
    scene.add(holder);
    const n = { group: holder, busMesh, carMesh, type: 'bus', halfL: NPC_BUS_HALF_L, halfW: NPC_BUS_HALF_W,
                dx: 0, dz: -1, base: 0, along: 0, laneNow: 4.47, laneTarget: 4.47,
                wx: 0, wz: 0, v: 10, cruise: 10, stopT: 0, honkT: 0, honked: false, nextCross: 0 };
    npcs.push(n);
    npcSpawn(n);
  }
}

/* 判断某个车道在我们前方是否空着（用于选避让车道） */
function laneClear(n, lane){
  const dir = n.dz !== 0 ? n.dz : n.dx;
  for (const o of npcs){
    if (o === n) continue;
    if (Math.abs(o.base - n.base) > 0.01) continue;
    if ((o.dz !== 0 ? o.dz : o.dx) !== dir) continue;
    if (Math.abs(o.laneNow - lane) > 2.3) continue;
    const gap = (o.along - n.along) * dir;
    if (gap > -8 && gap < 36) return false;
  }
  return true;
}

/* 这辆车是顺着道路方向，还是逆向的 */
function npcIsForward(n){
  return (n.dz !== 0 ? n.dz : n.dx) === routeDirFor(n.dz !== 0, n.base);
}

/* 同车道前方有车时跟随，避免互相穿过 */
function npcFollowCap(n){
  const gap = n.halfL * 2 + 7;
  let cap = Infinity;
  for (const o of npcs){
    if (o === n) continue;
    const rx = o.wx - n.wx, rz = o.wz - n.wz;
    const ahead = rx * n.dx + rz * n.dz;
    const lat = Math.abs(rx * (-n.dz) + rz * n.dx);
    if (ahead > 0 && ahead < gap && lat < (n.halfW + o.halfW + 0.4)){
      cap = Math.min(cap, Math.max(0, o.v * 0.92));
    }
  }
  return cap;
}

function updateTraffic(dt){
  const bx = bus.position.x, bz = bus.position.z;
  for (const n of npcs){
    const dir = n.dz !== 0 ? n.dz : n.dx;

    /* 车道柔性过渡 */
    const dLane = n.laneTarget - n.laneNow;
    if (Math.abs(dLane) > 0.02) n.laneNow += dLane * Math.min(1, dt * 5.0);
    else n.laneNow = n.laneTarget;

    /* 与玩家的相对位置（在 NPC 自己的车身坐标里） */
    const rx = bx - n.wx, rz = bz - n.wz;
    const ahead = rx * n.dx + rz * n.dz;                  // 玩家在我前方多正面
    const lat = Math.abs(rx * (-n.dz) + rz * n.dx);       // 横向偏离

    const touch = ahead > -7 && ahead < n.halfL + 6 && lat < 3.1;   // 已经蹭上了
    const blocking = ahead > 2 && ahead < 32 && lat < 2.9;          // 前方有我挡着

    n.honkCool = Math.max(0, n.honkCool - dt);
    n.cool = Math.max(0, n.cool - dt);

    /* 蹭上玩家：倒车让路，并挪去草地 */
    if (touch && n.revT <= 0 && n.cool <= 0){
      n.revT = 1.5; n.cool = 7;
      n.laneTarget = laneClear(n, NPC_LANE_MID) ? NPC_LANE_MID : n.homeLane;
      if (n.honkCool <= 0){ AUDIO.honk(); n.honkCool = 4.5; }
    }

    let targetV;
    if (n.revT > 0){
      n.revT -= dt;
      targetV = -3.6;
      n.v += (targetV - n.v) * Math.min(1, dt * 6);
      if (n.revT <= 0) n.revT = 0;
    } else {
      if (blocking){
        n.clearT = 0;
        /* 只有顺向车可以借中间车道绕过去；借道不成（中间也堵）就原地排队等 */
        const passable = npcIsForward(n) && laneClear(n, NPC_LANE_MID);
        if (passable && n.laneTarget === n.homeLane) n.laneTarget = NPC_LANE_MID;
        if (!n.wasBlocking && n.honkCool <= 0){ AUDIO.honk(); n.honkCool = 6; }
        /* 越靠近玩家越慢：32 米开始收油，8 米停住；能借道就边慢边并出去 */
        const room = clamp((ahead - 8) / 24, 0, 1);
        targetV = passable ? n.cruise * (0.45 + 0.55 * room) : n.cruise * room;
      } else {
        n.clearT += dt;
        /* 玩家就在旁边时不急着并回原车道，免得贴脸 */
        const playerNear = Math.abs(ahead) < 14 && lat < 9.5;
        if (n.clearT > 2.5 && !playerNear) n.laneTarget = n.homeLane;
        targetV = Math.min(n.cruise, npcFollowCap(n));
      }
      n.wasBlocking = blocking;
      n.v += (targetV - n.v) * Math.min(1, dt * 2.2);
      if (n.v < 0) n.v = 0;
    }

    n.along += n.v * dt * dir;     // along 沿道路坐标恒随行进方向增长/减小

    /* 到达路口：随机直行 / 右转 / 左转 */
    const dirSign = dir;
    const hitCross = dirSign > 0 ? (n.along >= n.nextCross) : (n.along <= n.nextCross);
    if (hitCross){
      n.along = n.nextCross;
      npcApply(n);
      const wx = n.wx, wz = n.wz;

      const r = Math.random();
      let ndx = n.dx, ndz = n.dz;
      if (r < 0.32){ ndx = -n.dz; ndz = n.dx; }        // 右转
      else if (r < 0.62){ ndx = n.dz; ndz = -n.dx; }   // 左转

      if (ndx !== n.dx || ndz !== n.dz){
        n.dx = ndx; n.dz = ndz;
        if (n.dz !== 0){ n.base = wx; n.along = wz; }
        else { n.base = wz; n.along = wx; }
        n.laneTarget = n.homeLane; n.clearT = 0; n.revT = 0;
        npcApply(n);
      }
      n.nextCross = n.along + (n.dz !== 0 ? n.dz : n.dx) * GRID;
    }

    npcApply(n);

    /* 高速从身边掠过 → 一声“呼——” */
    const pfX = -Math.sin(state.yaw), pfZ = -Math.cos(state.yaw);
    const prX = -pfZ, prZ = pfX;
    const rpx = n.wx - bx, rpz = n.wz - bz;
    const alongP = rpx * pfX + rpz * pfZ;
    const latP = Math.abs(rpx * prX + rpz * prZ);
    n.passCool = Math.max(0, n.passCool - dt);
    if (n.prevAlong !== undefined && Math.sign(alongP) !== Math.sign(n.prevAlong) &&
        latP > 2.2 && latP < 9.5 && n.passCool <= 0 && Math.abs(n.v) > 7){
      AUDIO.passby(Math.abs(n.v) - Math.max(0, state.v) * 0.3);
      n.passCool = 3.2;
    }
    n.prevAlong = alongP;

    /* 离玩家太远 → 重新投放 */
    const dxp = n.wx - bx, dzp = n.wz - bz;
    if (dxp * dxp + dzp * dzp > 300 * 300) npcSpawn(n);
    n.group.visible = (dxp * dxp + dzp * dzp) < 300 * 300;
  }

  /* 重建碰撞箱 */
  npcBoxes.length = 0;
  for (const n of npcs){
    if (!n.group.visible) continue;
    if (n.dz !== 0) npcBoxes.push({ x0: n.wx - n.halfW, x1: n.wx + n.halfW, z0: n.wz - n.halfL, z1: n.wz + n.halfL });
    else npcBoxes.push({ x0: n.wx - n.halfL, x1: n.wx + n.halfL, z0: n.wz - n.halfW, z1: n.wz + n.halfW });
  }
}

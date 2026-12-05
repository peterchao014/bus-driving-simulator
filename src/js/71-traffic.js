/* ============================================================
   6.5 NPC 公交（右侧两车道同向 + 左侧一车道逆向）
   ============================================================ */
const npcBoxes = [];              // 每帧重建的 NPC 碰撞箱（世界 AABB）
const NPC_COUNT = 6;
const NPC_LEN = 11.2, NPC_HALF_L = 5.6, NPC_HALF_W = 1.55;
const NPC_LANE_RIGHT = 4.47;      // 最右车道中心
const NPC_LANE_MID = 0.0;         // 中间车道中心
const NPC_LANE_OPP = 4.47;        // 逆向车道中心（同样取“自身右侧 4.47”，右向量随方向翻转）

const npcWheelGeo = (() => {
  const g = new THREE.CylinderGeometry(0.56, 0.56, 0.36, 10);
  g.rotateZ(Math.PI / 2);
  return g;
})();
const npcWheelMat = lam({ color: 0x23282e });
const NPC_COLORS = [0x2f6fb8, 0xc4513f, 0x3f8a5c, 0xe0b13a, 0x6f5cc0, 0x2b8f9c];

function makeNpcBus(ci){
  const g = new THREE.Group();
  const body = new THREE.Mesh(GEO.unitBox, lam({ color: NPC_COLORS[ci % NPC_COLORS.length] }));
  body.scale.set(3.0, 2.45, NPC_LEN); body.position.y = 1.72; g.add(body);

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

/* 在玩家附近重新放置一辆 NPC */
function npcSpawn(n){
  const alongZ = Math.random() < 0.5;
  const px = bus.position.x, pz = bus.position.z;
  const near = Math.round((alongZ ? px : pz) / GRID);
  const base = (near + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))) * GRID;

  const roadSgn = routeDirFor(alongZ, base);            // 该道路同向车流方向
  const sameDir = Math.random() < 0.62;                 // 多数与道路同向
  const dsign = sameDir ? roadSgn : -roadSgn;
  n.dx = alongZ ? 0 : dsign;
  n.dz = alongZ ? dsign : 0;
  n.base = base;
  n.along = (alongZ ? pz : px) + (Math.random() < 0.5 ? -1 : 1) * (35 + Math.random() * 150);

  let laneOff = NPC_LANE_OPP;                            // 逆向只走左侧一条
  if (sameDir) laneOff = Math.random() < 0.5 ? NPC_LANE_RIGHT : NPC_LANE_MID;
  n.laneTarget = laneOff;
  n.laneNow = laneOff;
  n.v = 9 + Math.random() * 5;
  n.cruise = 9 + Math.random() * 5;
  n.stopT = 0; n.honkT = 0; n.honked = false;
  n.nextCross = n.along + (n.dz !== 0 ? n.dz : n.dx) * GRID;
  npcApply(n);
  n.group.visible = true;
}

function initTraffic(){
  for (let i = 0; i < NPC_COUNT; i++){
    const g = makeNpcBus(i);
    scene.add(g);
    const n = { group: g, dx: 0, dz: -1, base: 0, along: 0, laneNow: 4.47, laneTarget: 4.47,
                wx: 0, wz: 0, v: 10, cruise: 10, stopT: 0, honkT: 0, honked: false, nextCross: 0 };
    npcs.push(n);
    npcSpawn(n);
  }
}

/* 判断前方是否有玩家车挡住（用于停车 + 鸣笛） */
function npcBlockedBy(n){
  const rx = bus.position.x - n.wx, rz = bus.position.z - n.wz;
  const ahead = rx * n.dx + rz * n.dz;                  // 沿行驶方向
  const lat = Math.abs(rx * (-n.dz) + rz * n.dx);       // 横向
  return ahead > -2 && ahead < 26 && lat < 2.9;
}

function updateTraffic(dt){
  for (const n of npcs){
    /* 车道柔性过渡 */
    const dLane = n.laneTarget - n.laneNow;
    if (Math.abs(dLane) > 0.02) n.laneNow += dLane * Math.min(1, dt * 4.5);
    else n.laneNow = n.laneTarget;

    /* 前方有车/玩家：停车 + 鸣笛 */
    const blocked = npcBlockedBy(n);
    if (blocked){
      n.stopT += dt;
      n.honkT += dt;
      if (!n.honked){ if (n.honkT > 0.35){ AUDIO.honk(); n.honked = true; n.honkT = 0; } }
      else if (n.honkT > 1.9){ AUDIO.honk(); n.honkT = 0; }
    } else {
      n.stopT = 0; n.honkT = 0; n.honked = false;
    }
    const targetV = blocked ? 0 : n.cruise;
    n.v += (targetV - n.v) * Math.min(1, dt * (blocked ? 4.5 : 1.6));
    if (n.v < 0.05 && blocked) n.v = 0;

    n.along += n.v * dt;

    /* 到达路口：随机直行 / 右转 / 左转 */
    const dirSign = n.dz !== 0 ? n.dz : n.dx;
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
        const roadSgn = routeDirFor(n.dz !== 0, n.base);
        const sameDir = (n.dz !== 0 ? n.dz : n.dx) === roadSgn;
        n.laneTarget = sameDir
          ? (Math.random() < 0.5 ? NPC_LANE_RIGHT : NPC_LANE_MID)
          : NPC_LANE_OPP;
      }
      n.nextCross = n.along + (n.dz !== 0 ? n.dz : n.dx) * GRID;
    }

    npcApply(n);

    /* 离玩家太远 → 重新投放 */
    const dxp = n.wx - bus.position.x, dzp = n.wz - bus.position.z;
    if (dxp * dxp + dzp * dzp > 330 * 330) npcSpawn(n);
    n.group.visible = (dxp * dxp + dzp * dzp) < 260 * 260;
  }

  /* 重建碰撞箱 */
  npcBoxes.length = 0;
  for (const n of npcs){
    if (!n.group.visible) continue;
    if (n.dz !== 0) npcBoxes.push({ x0: n.wx - NPC_HALF_W, x1: n.wx + NPC_HALF_W, z0: n.wz - NPC_HALF_L, z1: n.wz + NPC_HALF_L });
    else npcBoxes.push({ x0: n.wx - NPC_HALF_L, x1: n.wx + NPC_HALF_L, z0: n.wz - NPC_HALF_W, z1: n.wz + NPC_HALF_W });
  }
}

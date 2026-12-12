/* ============================================================
   6. 路网与街景（三车道 + 十字路口）
   ============================================================ */
const GRID = 220;     // 道路中心线间距（一个街区）
const RW = 8.6;       // 道路半宽（三车道共 17.2 米）
const LANE_O = 5.72;  // 最右侧车道中心偏移（车道路宽 5.73）
const WALK_W = 3.2;   // 人行道宽
const CELL = GRID;    // 分块边长 = 一个街区

const GEO = {
  unitBox: new THREE.BoxGeometry(1, 1, 1),
  trunk: new THREE.CylinderGeometry(0.12, 0.18, 2.6, 5),
  leaf: new THREE.IcosahedronGeometry(1, 1),
};

/* 行车路线：直行若干街区，段末左转/右转/继续 */
const routeLegs = [];
let routeSeed = 20261205;

const STOP_GAP_MIN = 420;   // 两站最小间隔（米）

function genRoute(sx0, sz0, dx0, dz0, tStart){
  const rnd = mulberry32(routeSeed++);
  const legs = [];
  let x = sx0, z = sz0, dx = dx0, dz = dz0;
  let sinceStop = tStart;   // 距上一站已走的距离
  for (let i = 0; i < 90; i++){
    const firstLong = tStart + 100 > GRID - 30;
    const blocks = i === 0 ? (firstLong ? 2 : 1) : (rnd() < 0.55 ? 1 : 2);
    const len = blocks * GRID;
    let turn = 'straight';
    if (i >= 1){
      const r = rnd();
      turn = r < 0.34 ? 'left' : (r < 0.68 ? 'right' : 'straight');
    }
    let stT = null;
    if (i === 0 && sinceStop + 100 < len - 30){
      stT = clamp(sinceStop + 100, 70, len - 40);
    } else if (sinceStop + (len - 40) >= STOP_GAP_MIN){
      stT = len - 40;
    }
    if (stT !== null) sinceStop = len - stT;
    else sinceStop += len;
    legs.push({ sx: x, sz: z, dx, dz, len, turn, stT });
    x += dx * len; z += dz * len;
    if (turn === 'left'){ const nx = dz, nz = -dx; dx = nx; dz = nz; }
    else if (turn === 'right'){ const nx = -dz, nz = dx; dx = nx; dz = nz; }
  }
  return legs;
}

routeLegs.push(...genRoute(0, 0, 0, -1, 30));

/* 站后地标占地：预先算出每站后方地标的中心，建楼时避开，给地标留出广场 */
const LM_SETBACK = 16.5;      // 地标在站台后方再退 16.5 米
const LM_CLEAR = 16;          // 地标广场半径（不盖楼）
const STOP_SPOTS = [];
function computeStopSpots(){
  for (const l of routeLegs){
    if (l.stT === null || l.stT === undefined) continue;
    const t = clamp(l.stT, 60, l.len - 20);
    const rx = -l.dz, rz = l.dx;
    const x = l.sx + l.dx * t + rx * (RW + 1.5 + LM_SETBACK);
    const z = l.sz + l.dz * t + rz * (RW + 1.5 + LM_SETBACK);
    if (STOP_SPOTS.some(p => Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3)) continue;
    STOP_SPOTS.push({ x, z, r: LM_CLEAR });
  }
}
computeStopSpots();

/* 矩形拼合器 */
function quadBuilder(){
  const P = [], U = [], I = [];
  let n = 0;
  return {
    rect(x0, x1, z0, z1, uv){
      if (x1 - x0 < 0.02 || z1 - z0 < 0.02) return;
      const w = x1 - x0, d = z1 - z0, u = uv || 4;
      P.push(x0, 0, z0,  x0, 0, z1,  x1, 0, z1,  x1, 0, z0);
      U.push(0, 0,  0, d / u,  w / u, d / u,  w / u, 0);
      I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      n += 4;
    },
    geo(){
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    }
  };
}

function segSub(a0, a1, holes){
  let segs = [[a0, a1]];
  for (const h of holes){
    const out = [];
    for (const [s, e] of segs){
      if (h[1] <= s || h[0] >= e){ out.push([s, e]); continue; }
      if (h[0] > s) out.push([s, h[0]]);
      if (h[1] < e) out.push([h[1], e]);
    }
    segs = out;
  }
  return segs;
}

function dashLine(b, fixed, from, to, alongZ){
  const P = 8.5, DL = 4.4;
  let s = Math.floor(from / P) * P;
  for (let v = s; v < to; v += P){
    const a = Math.max(v + 0.9, from), e = Math.min(v + 0.9 + DL, to);
    if (e - a < 0.6) continue;
    if (alongZ) b.rect(fixed - 0.09, fixed + 0.09, a, e, 1);
    else b.rect(a, e, fixed - 0.09, fixed + 0.09, 1);
  }
}

/* 每条道路的“同向双车道”所在方向：优先取路线段方向，否则按轴向默认(+1) */
function routeDirFor(alongZ, coord){
  for (let i = 0, n = Math.min(routeLegs.length, 24); i < n; i++){
    const l = routeLegs[i];
    if (alongZ){
      if (l.dz !== 0 && Math.abs(l.sx - coord) < 0.5) return l.dz > 0 ? 1 : -1;
    } else {
      if (l.dx !== 0 && Math.abs(l.sz - coord) < 0.5) return l.dx > 0 ? 1 : -1;
    }
  }
  return 1;
}

function mergeBoxes(items, mat){
  const P = GEO.unitBox.attributes.position, N = GEO.unitBox.attributes.normal;
  const U = GEO.unitBox.attributes.uv, I = GEO.unitBox.index;
  const pos = [], nor = [], uv = [], idx = [];
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  let off = 0;
  for (const it of items){
    m.makeRotationY(it.ry || 0);
    m.scale(new THREE.Vector3(it.sx, it.sy, it.sz));
    m.setPosition(it.x, it.y, it.z);
    nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++){
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      nor.push(v.x, v.y, v.z);
      uv.push(U.getX(i), U.getY(i));
    }
    for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + off);
    off += P.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return new THREE.Mesh(g, mat);
}

function addShelter(parent, x, z){
  const roof = new THREE.Mesh(GEO.unitBox, MAT.sign);
  roof.scale.set(2.4, 0.12, 5.4); roof.position.set(x, 2.52, z); parent.add(roof);
  for (const dz of [-2.3, 2.3]){
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), MAT.pole);
    post.position.set(x + 0.9, 1.45, z + dz); parent.add(post);
  }
  const bench = new THREE.Mesh(GEO.unitBox, MAT.roof);
  bench.scale.set(0.45, 0.08, 3.8); bench.position.set(x + 0.7, 0.95, z); parent.add(bench);
  const backrest = new THREE.Mesh(GEO.unitBox, MAT.roof);
  backrest.scale.set(0.08, 0.5, 3.8); backrest.position.set(x + 0.42, 1.2, z); parent.add(backrest);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), MAT.metal);
  sp.position.set(x + 0.3, 1.5, z - 3.1); parent.add(sp);
  const plate = new THREE.Mesh(GEO.unitBox, MAT.sign);
  plate.scale.set(0.34, 0.62, 0.9); plate.position.set(x + 0.3, 2.6, z - 3.1); parent.add(plate);
  const plate2 = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.56), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  plate2.rotation.y = Math.PI / 2; plate2.position.set(x + 0.125, 2.6, z - 3.1); parent.add(plate2);
}

/* ---------------- 加油站（每 5 个路口一座） ---------------- */
const gasStations = new Map();
const pavedRects = [];       // 加油站场地 + 进出辅道，视作铺装路面（不算越野）
const GAS_SIGN_MAT = (function(){
  const c = document.createElement('canvas'); c.width = 320; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = '#0f8a4d'; x.fillRect(0, 0, 320, 160);
  x.fillStyle = '#ffffff';
  x.textAlign = 'center';
  x.font = 'bold 66px "PingFang SC","Microsoft YaHei",sans-serif';
  x.fillText('加油站', 160, 76);
  x.font = 'bold 30px sans-serif';
  x.fillText('GAS  STATION', 160, 124);
  return new THREE.MeshBasicMaterial({ map: texFrom(c) });
})();

function addGasStation(parent, gx, gz, roadZ){
  const apronM = lam({ color: 0x525860 });
  const padM = lam({ color: 0x646b74 });
  const canopyM = lam({ color: 0xeef3f7 });
  const stripeM = lam({ color: 0x12924f });
  const bodyM = lam({ color: 0xdfe6ee });
  const scrM = new THREE.MeshBasicMaterial({ color: 0x2ea0d6 });

  /* 场地铺装 */
  const apron = new THREE.Mesh(GEO.unitBox, apronM);
  apron.scale.set(15, 0.07, 19); apron.position.set(gx, 0.06, gz); parent.add(apron);

  /* 从主车道接一条进出辅道（跨过人行道，带缓坡与入口标线） */
  const dW = 4.4;                                   // 辅道半宽
  const dz0 = roadZ + RW - 0.4, dz1 = gz - 9.5 + 1.2;
  const dLen = dz1 - dz0;
  const drive = new THREE.Mesh(GEO.unitBox, apronM);
  drive.scale.set(dW * 2, 0.16, dLen);
  drive.position.set(gx, 0.16, (dz0 + dz1) / 2);
  parent.add(drive);
  /* 路缘缓坡（人行道那段带一点斜面，开上去不颠） */
  const ramp = new THREE.Mesh(GEO.unitBox, apronM);
  ramp.scale.set(dW * 2, 0.06, WALK_W + 1.4);
  ramp.position.set(gx, 0.215, roadZ + RW + (WALK_W + 1.4) / 2 - 0.2);
  parent.add(ramp);
  /* 辅道两侧白边线 */
  for (const sx of [-1, 1]){
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, dLen), MAT.lineWhite);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(gx + sx * (dW - 0.18), 0.262, (dz0 + dz1) / 2);
    parent.add(edge);
  }
  /* 入口导向箭头（简洁两块白条） */
  for (const [zz, w] of [[roadZ + RW + 1.2, 2.0], [roadZ + RW + 3.6, 1.2]]){
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.22), MAT.lineWhite);
    mark.rotation.x = -Math.PI / 2;
    mark.position.set(gx, 0.264, zz);
    parent.add(mark);
  }

  /* 记入铺装区域：场地 + 辅道 + 缓坡 */
  pavedRects.push({ x0: gx - 7.5, x1: gx + 7.5, z0: gz - 9.5, z1: gz + 9.5 });
  pavedRects.push({ x0: gx - dW, x1: gx + dW, z0: dz0, z1: dz1 });
  pavedRects.push({ x0: gx - dW, x1: gx + dW, z0: roadZ + RW - 0.6, z1: roadZ + RW + WALK_W + 1.2 });

  /* 顶棚 + 绿色腰线 */
  const roof = new THREE.Mesh(GEO.unitBox, canopyM);
  roof.scale.set(14, 0.30, 9.4); roof.position.set(gx, 4.72, gz - 1); parent.add(roof);
  const band = new THREE.Mesh(GEO.unitBox, stripeM);
  band.scale.set(14.06, 0.30, 9.46); band.position.set(gx, 4.45, gz - 1); parent.add(band);

  /* 顶棚立柱 */
  for (const dx of [-6.2, 6.2]){
    for (const dz of [-3.6, 3.6]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.3, 8), MAT.pole);
      col.position.set(gx + dx, 2.35, gz - 1 + dz); parent.add(col);
      parent.userData.boxes && parent.userData.boxes.push({ x0: gx + dx - 0.34, x1: gx + dx + 0.34, z0: gz - 1 + dz - 0.34, z1: gz - 1 + dz + 0.34 });
    }
  }

  /* 加油机（两座岛） */
  for (const dx of [-3.4, 3.4]){
    const island = new THREE.Mesh(GEO.unitBox, padM);
    island.scale.set(1.05, 0.24, 3.4); island.position.set(gx + dx, 0.22, gz - 1); parent.add(island);
    const pump = new THREE.Mesh(GEO.unitBox, bodyM);
    pump.scale.set(0.66, 1.55, 0.76); pump.position.set(gx + dx, 1.02, gz - 1); parent.add(pump);
    const cap = new THREE.Mesh(GEO.unitBox, stripeM);
    cap.scale.set(0.70, 0.22, 0.80); cap.position.set(gx + dx, 1.80, gz - 1); parent.add(cap);
    for (const sgn of [-1, 1]){
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), scrM);
      scr.position.set(gx + dx + sgn * 0.34, 1.28, gz - 1);
      scr.rotation.y = sgn * Math.PI / 2;
      parent.add(scr);
    }
    parent.userData.boxes && parent.userData.boxes.push({ x0: gx + dx - 0.5, x1: gx + dx + 0.5, z0: gz - 2.8, z1: gz + 0.8 });
  }

  /* 招牌 */
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.0, 8), MAT.pole);
  pole.position.set(gx - 7.4, 3.0, gz + 6.6); parent.add(pole);
  const back = new THREE.Mesh(GEO.unitBox, lam({ color: 0x0b5c37 }));
  back.scale.set(4.4, 2.3, 0.14); back.position.set(gx - 7.4, 6.0, gz + 6.68); parent.add(back);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), GAS_SIGN_MAT);
  board.position.set(gx - 7.4, 6.0, gz + 6.6);
  parent.add(board);
  const board2 = board.clone(); board2.rotation.y = Math.PI; board2.position.z = gz + 6.75; parent.add(board2);
  parent.userData.boxes && parent.userData.boxes.push({ x0: gx - 7.75, x1: gx - 7.05, z0: gz + 6.25, z1: gz + 6.95 });
}

function buildCell(ix, iz){
  const X0 = ix * CELL, X1 = X0 + CELL, Z0 = iz * CELL, Z1 = Z0 + CELL;
  const g = new THREE.Group();
  g.userData = { cx: (X0 + X1) / 2, cz: (Z0 + Z1) / 2, boxes: [] };

  /* 每 5 个路口设一座加油站（放在该街区的路口角上） */
  const hasStation = (ix % 5 === 0 && iz % 5 === 0);
  if (hasStation){
    const gx = X0 + 24, gz = Z0 + 26;
    addGasStation(g, gx, gz, Z0);
    gasStations.set(ix + '_' + iz, { x: gx, z: gz });
  }

  const roadB = quadBuilder(), walkB = quadBuilder(), dashB = quadBuilder(), edgeB = quadBuilder();
  const yellowB = quadBuilder();
  const cxL = ix * GRID, cxR = (ix + 1) * GRID;
  const czB = iz * GRID, czT = (iz + 1) * GRID;
  const vHoles = [[cxL - RW, cxL + RW], [cxR - RW, cxR + RW]];
  const hHoles = [[czB - RW, czB + RW], [czT - RW, czT + RW]];

  for (const cx of [cxL, cxR]){
    const x0 = Math.max(cx - RW, X0), x1 = Math.min(cx + RW, X1);
    if (x1 - x0 < 0.05) continue;
    const sgn = routeDirFor(true, cx);          // 同向车流沿 z 的符号
    const dashX = cx - sgn * 2.87;              // 同向两车道之间的白虚线
    const yellowX = cx + sgn * 2.87;            // 同向与逆向之间的黄实线
    const segs = segSub(Z0, Z1, hHoles);
    for (const [a, b] of segs){
      roadB.rect(x0, x1, a, b, 4);
      dashLine(dashB, dashX, a, b, true);
      yellowB.rect(yellowX - 0.09, yellowX + 0.09, a, b, 1);
      edgeB.rect(cx - 8.22, cx - 8.04, a, b, 1);
      edgeB.rect(cx + 8.04, cx + 8.22, a, b, 1);
    }
  }
  for (const cz of [czB, czT]){
    const z0 = Math.max(cz - RW, Z0), z1 = Math.min(cz + RW, Z1);
    if (z1 - z0 < 0.05) continue;
    const sgn = routeDirFor(false, cz);         // 同向车流沿 x 的符号
    const dashZ = cz + sgn * 2.87;
    const yellowZ = cz - sgn * 2.87;
    const segs = segSub(X0, X1, vHoles);
    for (const [a, b] of segs){
      roadB.rect(a, b, z0, z1, 4);
      dashLine(dashB, dashZ, a, b, false);
      yellowB.rect(a, b, yellowZ - 0.09, yellowZ + 0.09, 1);
      edgeB.rect(a, b, cz - 8.22, cz - 8.04, 1);
      edgeB.rect(a, b, cz + 8.04, cz + 8.22, 1);
    }
  }
  for (const cx of [cxL, cxR]){
    for (const cz of [czB, czT]){
      const x0 = Math.max(cx - RW, X0), x1 = Math.min(cx + RW, X1);
      const z0 = Math.max(cz - RW, Z0), z1 = Math.min(cz + RW, Z1);
      if (x1 - x0 > 0.05 && z1 - z0 > 0.05) roadB.rect(x0, x1, z0, z1, 4);
    }
  }

  /* 人行道：先纵向，再横向（横向避开纵向整条） */
  for (const cx of [cxL, cxR]){
    const xL = Math.max(cx - RW - WALK_W, X0), xRa = Math.min(cx - RW, X1);
    const xR0 = Math.max(cx + RW, X0), xR1 = Math.min(cx + RW + WALK_W, X1);
    for (const [a, b] of segSub(Z0, Z1, hHoles)){
      if (xRa - xL > 0.05) walkB.rect(xL, xRa, a, b, 3);
      if (xR1 - xR0 > 0.05) walkB.rect(xR0, xR1, a, b, 3);
    }
  }
  const vWalkHoles = [[cxL - RW - WALK_W, cxL + RW + WALK_W], [cxR - RW - WALK_W, cxR + RW + WALK_W]];
  for (const cz of [czB, czT]){
    const zB0 = Math.max(cz - RW - WALK_W, Z0), zB1 = Math.min(cz - RW, Z1);
    const zT0 = Math.max(cz + RW, Z0), zT1 = Math.min(cz + RW + WALK_W, Z1);
    for (const [a, b] of segSub(X0, X1, vWalkHoles)){
      if (zB1 - zB0 > 0.05) walkB.rect(a, b, zB0, zB1, 3);
      if (zT1 - zT0 > 0.05) walkB.rect(a, b, zT0, zT1, 3);
    }
  }

  const roadMesh = new THREE.Mesh(roadB.geo(), MAT.road);
  roadMesh.position.y = 0.02;
  const walkMesh = new THREE.Mesh(walkB.geo(), MAT.walk);
  walkMesh.position.y = 0.14;
  const dashMesh = new THREE.Mesh(dashB.geo(), MAT.lineWhite);
  dashMesh.position.y = 0.046;
  const edgeMesh = new THREE.Mesh(edgeB.geo(), MAT.lineWhite);
  edgeMesh.position.y = 0.048;
  const yellowMesh = new THREE.Mesh(yellowB.geo(), MAT.lineYellow);
  yellowMesh.position.y = 0.047;
  g.add(roadMesh, walkMesh, dashMesh, edgeMesh, yellowMesh);

  /* 楼群 */
  const rnd = mulberry32(((ix + 500) * 73856093) ^ ((iz + 500) * 19349663));
  const fx0 = X0 + RW + WALK_W + 3, fx1 = X1 - RW - WALK_W - 3;
  const fz0 = Z0 + RW + WALK_W + 3, fz1 = Z1 - RW - WALK_W - 3;
  for (let r = 0; r < 2; r++){
    for (let c = 0; c < 2; c++){
      if (hasStation) continue;              // 加油站街区留空，供加油站与场地
      if (rnd() < 0.10) continue;
      const cw = (fx1 - fx0) / 2, ch = (fz1 - fz0) / 2;
      const w = Math.min(cw - 8, 30 + rnd() * 46);
      const d = Math.min(ch - 8, 28 + rnd() * 46);
      const h = 15 + rnd() * 36;
      const bx = fx0 + c * cw + cw / 2 + (rnd() - 0.5) * (cw - w - 6);
      const bz = fz0 + r * ch + ch / 2 + (rnd() - 0.5) * (ch - d - 6);
      /* 地标广场范围内不盖楼 */
      if (STOP_SPOTS.some(p => Math.abs(p.x - bx) < p.r + w / 2 && Math.abs(p.z - bz) < p.r + d / 2)) continue;
      const b = new THREE.Mesh(GEO.unitBox, MAT.building[Math.floor(rnd() * MAT.building.length)]);
      b.scale.set(w, h, d); b.position.set(bx, h / 2 + 1.4, bz); g.add(b);
      const shop = new THREE.Mesh(GEO.unitBox, MAT.shop[Math.floor(rnd() * MAT.shop.length)]);
      shop.scale.set(w * 0.995, 1.7, d * 0.995); shop.position.set(bx, 0.85, bz); g.add(shop);
      const par = new THREE.Mesh(GEO.unitBox, MAT.roof);
      par.scale.set(w * 1.03, 0.9, d * 1.03); par.position.set(bx, h + 1.4, bz); g.add(par);
      g.userData.boxes.push({ x0: bx - w / 2, x1: bx + w / 2, z0: bz - d / 2, z1: bz + d / 2 });
    }
  }

  /* 行道树 */
  const treePos = [];
  for (let k = 0; k < 3; k++){
    const tz = Z0 + 22 + k * 58 + rnd() * 12;
    const tx = X0 + 22 + k * 58 + rnd() * 12;
    treePos.push([X0 + RW + 1.5, tz], [X1 - RW - 1.5, tz], [tx, Z0 + RW + 1.5], [tx, Z1 - RW - 1.5]);
  }
  const nT = treePos.length;
  const trunkI = new THREE.InstancedMesh(GEO.trunk, MAT.trunk, nT);
  const leafI = new THREE.InstancedMesh(GEO.leaf, MAT.leaf, nT * 2);
  trunkI.frustumCulled = false; leafI.frustumCulled = false;
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3();
  const upV = new THREE.Vector3(0, 1, 0);
  let li = 0;
  for (let i = 0; i < nT; i++){
    const k = 0.85 + rnd() * 0.4;
    qq.setFromAxisAngle(upV, rnd() * 6.28);
    pp.set(treePos[i][0], 1.3 * k, treePos[i][1]); ss.set(k, k, k);
    mm.compose(pp, qq, ss); trunkI.setMatrixAt(i, mm);
    pp.set(treePos[i][0], 2.9 * k, treePos[i][1]); ss.set(1.45 * k, 1.3 * k, 1.45 * k);
    mm.compose(pp, qq, ss); leafI.setMatrixAt(li++, mm);
    pp.set(treePos[i][0] + (rnd() - 0.5) * 0.6, 3.9 * k, treePos[i][1] + (rnd() - 0.5) * 0.6);
    ss.set(1.0 * k, 0.95 * k, 1.0 * k);
    mm.compose(pp, qq, ss); leafI.setMatrixAt(li++, mm);
  }
  for (const [tvx, tvz] of treePos){
    if (STOP_SPOTS.some(p => Math.abs(p.x - tvx) < p.r && Math.abs(p.z - tvz) < p.r)) continue;
    g.userData.boxes.push({ x0: tvx - 0.5, x1: tvx + 0.5, z0: tvz - 0.5, z1: tvz + 0.5 });
  }
  trunkI.instanceMatrix.needsUpdate = true;
  leafI.instanceMatrix.needsUpdate = true;
  g.add(trunkI, leafI);

  /* 路灯 */
  const poleItems = [], glowItems = [];
  for (const [lx, lz] of [[X0 + RW + 1.3, Z0 + 55], [X0 + RW + 1.3, Z1 - 55],
                          [X1 - RW - 1.3, Z0 + 55], [X1 - RW - 1.3, Z1 - 55],
                          [X0 + 55, Z0 + RW + 1.3], [X1 - 55, Z0 + RW + 1.3],
                          [X0 + 55, Z1 - RW - 1.3], [X1 - 55, Z1 - RW - 1.3]]){
    poleItems.push({ x: lx, y: 3.3, z: lz, sx: 0.20, sy: 6.6, sz: 0.20 });
    poleItems.push({ x: lx, y: 0.24, z: lz, sx: 0.42, sy: 0.5, sz: 0.42 });
    poleItems.push({ x: lx, y: 6.72, z: lz, sx: 0.62, sy: 0.10, sz: 0.62 });
    glowItems.push({ x: lx, y: 6.54, z: lz, sx: 0.5, sy: 0.28, sz: 0.5 });
    g.userData.boxes.push({ x0: lx - 0.34, x1: lx + 0.34, z0: lz - 0.34, z1: lz + 0.34 });
  }
  g.add(mergeBoxes(poleItems, MAT.pole), mergeBoxes(glowItems, MAT.lampGlow));

  return g;
}

const cells = new Map();
function updateChunks(){
  const cx = Math.floor(bus.position.x / CELL), cz = Math.floor(bus.position.z / CELL);
  const keep = [];
  for (let i = cx - 1; i <= cx + 2; i++){
    for (let j = cz - 1; j <= cz + 2; j++){
      const key = i + ',' + j;
      keep.push(key);
      if (!cells.has(key)){
        const g = buildCell(i, j);
        scene.add(g);
        cells.set(key, g);
      }
    }
  }
  for (const [key, g] of cells){
    if (keep.indexOf(key) < 0){ scene.remove(g); cells.delete(key); }
  }
}

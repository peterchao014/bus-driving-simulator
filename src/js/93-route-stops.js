/* ============================================================
   10. 站点与导航
   ============================================================ */
const bannerEl = document.getElementById('banner');
const b1 = document.getElementById('b1');
const b2 = document.getElementById('b2');
const navArrowEl = document.getElementById('navArrow');
const navMainEl = document.getElementById('navMain');
const navSubEl = document.getElementById('navSub');
let bannerTimer = 0;

const stationLayer = new THREE.Group();
scene.add(stationLayer);
let stationBoxes = [];
let stationFor = -1;
let stationDoneFor = -1;
let stationMark = null;

function stationInfo(){
  const leg = routeLegs[legIdx];
  if (!leg || leg.stT === null || leg.stT === undefined) return null;
  const t = clamp(leg.stT, 60, leg.len - 20);
  const rx = -leg.dz, rz = leg.dx;
  return {
    leg, t, rx, rz,
    x: leg.sx + leg.dx * t + rx * LANE_O,
    z: leg.sz + leg.dz * t + rz * LANE_O,
    sx: leg.sx + leg.dx * t + rx * (RW + 1.5),
    sz: leg.sz + leg.dz * t + rz * (RW + 1.5),
    rot: Math.atan2(-leg.dx, -leg.dz),
  };
}


/* ---------------- 站后地标建筑 ---------------- */
const LM = {
  stone: lam({ color: 0xd9dee4 }),
  stone2: lam({ color: 0xb9c2cc }),
  glass: lam({ color: 0x8fb6cf }),
  glass2: lam({ color: 0x6d97b4 }),
  dark: lam({ color: 0x39424c }),
  red: lam({ color: 0xb4463c }),
  gold: lam({ color: 0xd8b45a }),
  green: lam({ color: 0x3f7c5c }),
};

function lmBox(parent, mat, w, h, d, x, y, z, ry){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  parent.add(m); return m;
}
function lmCyl(parent, mat, rt, rb, h, x, y, z, seg){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
  m.position.set(x, y, z); parent.add(m); return m;
}

/* 8 种地标，与站名一一对应 */
function addLandmark(parent, style){
  const g = new THREE.Group();
  parent.add(g);

  /* 地标前广场：铺装 + 两级台阶，避免直接坐在草上 */
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.10, 32), lam({ color: 0x9aa3ad }));
  pad.position.y = 0.05; g.add(pad);
  const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 0.10, 28), lam({ color: 0xb4bcc5 }));
  pad2.position.y = 0.14; g.add(pad2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(15.1, 0.10, 6, 40), lam({ color: 0x6f7a86 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.10; g.add(ring);
  if (style === 0){
    /* 城市广场：观光塔 + 尖顶 */
    lmBox(g, LM.stone, 9, 10, 9, 0, 5, 0);
    lmBox(g, LM.glass, 6.4, 12, 6.4, 0, 16, 0);
    lmCyl(g, LM.stone2, 3.2, 4.0, 3, 0, 23.5, 0, 12);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.0, 12, 10), LM.gold);
    spire.position.set(0, 31, 0); g.add(spire);
    lmBox(g, LM.stone2, 2.0, 8, 2.0, 0, 27, 0);
  } else if (style === 1){
    /* 人民公园：圆顶亭台 */
    lmBox(g, LM.stone, 13, 6, 13, 0, 3, 0);
    lmCyl(g, LM.stone2, 4.2, 4.6, 8, 0, 10, 0, 18);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), LM.green);
    dome.position.set(0, 14, 0); g.add(dome);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), LM.gold);
    top.position.set(0, 18.7, 0); g.add(top);
    for (const a of [0, 1.57, 3.14, 4.71]){
      lmCyl(g, LM.stone2, 0.4, 0.4, 8, Math.cos(a) * 5.2, 4, Math.sin(a) * 5.2, 8);
    }
  } else if (style === 2){
    /* 火车站前：钟楼 */
    lmBox(g, LM.stone, 8, 26, 8, 0, 13, 0);
    lmBox(g, LM.stone2, 9.4, 1.2, 9.4, 0, 26.6, 0);
    lmBox(g, LM.dark, 6.2, 5.2, 6.2, 0, 29.8, 0);
    for (const [dx, dz, ry] of [[0, -3.15, 0], [0, 3.15, Math.PI], [-3.15, 0, Math.PI / 2], [3.15, 0, -Math.PI / 2]]){
      const face = new THREE.Mesh(new THREE.CircleGeometry(2.0, 20), LM.gold);
      face.position.set(dx, 29.8, dz); face.rotation.y = ry; g.add(face);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 6, 4), LM.dark);
    roof.position.set(0, 35.4, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  } else if (style === 3){
    /* 科技园区：玻璃锥塔 */
    lmCyl(g, LM.stone, 7, 8.5, 5, 0, 2.5, 0, 8);
    lmCyl(g, LM.glass, 2.2, 6.6, 24, 0, 17, 0, 8);
    lmCyl(g, LM.glass2, 1.0, 2.2, 8, 0, 33, 0, 8);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.0, 6, 8), LM.dark);
    tip.position.set(0, 40, 0); g.add(tip);
  } else if (style === 4){
    /* 滨江路口：电视塔 */
    lmCyl(g, LM.stone2, 2.6, 4.4, 8, 0, 4, 0, 12);
    lmCyl(g, LM.stone, 1.3, 2.6, 20, 0, 18, 0, 12);
    lmCyl(g, LM.red, 2.9, 2.9, 3.2, 0, 28, 0, 14);
    lmCyl(g, LM.stone, 1.0, 1.0, 12, 0, 35, 0, 10);
    const ant = new THREE.Mesh(new THREE.ConeGeometry(0.35, 8, 8), LM.dark);
    ant.position.set(0, 45, 0); g.add(ant);
    for (const y of [16, 22]) lmCyl(g, LM.red, 1.9, 1.9, 0.5, 0, y, 0, 12);
  } else if (style === 5){
    /* 文化中心：双层穹顶 */
    lmBox(g, LM.stone, 18, 8, 14, 0, 4, 0);
    const d1 = new THREE.Mesh(new THREE.SphereGeometry(7.4, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), LM.stone2);
    d1.position.set(0, 8, 0); d1.scale.y = 0.72; g.add(d1);
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(4.0, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), LM.gold);
    d2.position.set(0, 13.4, 0); d2.scale.y = 0.8; g.add(d2);
    for (const x of [-8.6, 8.6]) lmBox(g, LM.stone2, 1.0, 9, 1.0, x, 4.5, 6.4);
  } else if (style === 6){
    /* 大学城：阶梯塔楼 */
    for (let i = 0; i < 5; i++){
      const w = 12 - i * 1.8;
      lmBox(g, i % 2 ? LM.stone2 : LM.stone, w, 5, w, 0, 2.5 + i * 5, 0);
    }
    lmBox(g, LM.glass, 3.4, 4, 3.4, 0, 28, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 4), LM.dark);
    cap.position.set(0, 31.6, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
  } else {
    /* 体育中心：碗形场馆 */
    lmCyl(g, LM.stone, 13, 14.5, 9, 0, 4.5, 0, 26);
    lmCyl(g, LM.stone2, 11.4, 12.2, 2.2, 0, 10.1, 0, 26);
    lmCyl(g, LM.dark, 10.4, 10.4, 0.8, 0, 9.4, 0, 26);
    for (const a of [0, 1.05, 2.09, 3.14, 4.19, 5.24]){
      const px = Math.cos(a) * 15.6, pz = Math.sin(a) * 15.6;
      lmBox(g, LM.stone2, 1.6, 12, 1.6, px, 6, pz);
    }
    lmBox(g, LM.red, 6, 1.2, 6, 0, 12.4, 0);
  }
  return g;
}

/* 地标位置：站台正后方固定退距，建楼时已在此预留广场，绝不会压到马路 */
function landmarkSpot(si){
  return {
    x: si.sx + si.rx * (LM_SETBACK),
    z: si.sz + si.rz * (LM_SETBACK),
  };
}

function buildStationLayer(){
  while (stationLayer.children.length) stationLayer.remove(stationLayer.children[0]);
  stationMark = null;
  stationFor = legIdx;
  stationBoxes = [];
  const si = stationInfo();
  if (!si) return;

  const sh = new THREE.Group();
  sh.position.set(si.sx, 0, si.sz);
  sh.rotation.y = si.rot;
  addShelter(sh, 0, 0);
  stationLayer.add(sh);

  /* 站正后方放一座地标建筑（贴站名循环取名，自动避开马路） */
  const lmIdx = served % stopNames.length;
  const spot = landmarkSpot(si);
  const lm = addLandmark(stationLayer, lmIdx);
  lm.position.set(spot.x, 0, spot.z);
  lm.rotation.y = si.rot + (lmIdx % 2 ? 0.18 : -0.12);
  const lr = (lmIdx === 5 || lmIdx === 7) ? 10 : 8;
  stationBoxes.push({ x0: spot.x - lr, x1: spot.x + lr, z0: spot.z - lr, z1: spot.z + lr });

  // 站台候车亭碰撞（本地 x ±1.2 / z ±3.3，按 90° 旋转换算成世界 AABB）
  const flat = Math.abs(Math.cos(si.rot)) > 0.5;
  const ex = flat ? 1.25 : 3.35, ez = flat ? 3.35 : 1.25;
  stationBoxes.push({ x0: si.sx - ex, x1: si.sx + ex, z0: si.sz - ez, z1: si.sz + ez });

  const mk = new THREE.Group();
  mk.position.set(si.x, 0, si.z);
  mk.rotation.y = si.rot;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 9.6), MAT.stopMark);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.045;
  plane.renderOrder = 3;
  mk.add(plane);
  stationLayer.add(mk);
  stationMark = plane;
  stationFor = legIdx;
}

function hideStationMark(){ if (stationMark) stationMark.visible = false; }

function legProject(){
  const leg = routeLegs[legIdx];
  return (bus.position.x - leg.sx) * leg.dx + (bus.position.z - leg.sz) * leg.dz;
}

let lostT = 0, lastResetAt = 0;

function resetRoute(){
  const yaw = state.yaw;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  let dx, dz;
  if (Math.abs(fx) > Math.abs(fz)){ dx = fx > 0 ? 1 : -1; dz = 0; }
  else { dx = 0; dz = fz > 0 ? 1 : -1; }
  const gx = Math.round(bus.position.x / GRID) * GRID;
  const gz = Math.round(bus.position.z / GRID) * GRID;
  let sx, sz;
  if (dx !== 0){
    sz = gz;
    sx = (dx > 0 ? Math.floor(bus.position.x / GRID) : Math.ceil(bus.position.x / GRID)) * GRID;
  } else {
    sx = gx;
    sz = (dz > 0 ? Math.floor(bus.position.z / GRID) : Math.ceil(bus.position.z / GRID)) * GRID;
  }
  const tStart = Math.max(0, (bus.position.x - sx) * dx + (bus.position.z - sz) * dz);
  routeLegs.length = 0;
  routeLegs.push(...genRoute(sx, sz, dx, dz, tStart));
  computeStopSpots();
  legIdx = 0;
  stopPhase = 'drive';
  stationDoneFor = -1;
  buildStationLayer();
}

function updateLeg(dt){
  if (legIdx >= routeLegs.length - 6) return;
  const leg = routeLegs[legIdx];
  const t = legProject();
  const lat = Math.abs((bus.position.x - leg.sx) * (-leg.dz) + (bus.position.z - leg.sz) * leg.dx);
  if (t > leg.len + 10 || (t > leg.len - 26 && lat > 16)){
    legIdx++;
    if (stopPhase !== 'stopped' && stopPhase !== 'boarding') stopPhase = 'drive';
    buildStationLayer();
    return;
  }
  // 偏离路线（拐错路口 / 漏拐）时重新规划
  if (Math.abs(state.v) > 2 && lat > 18) lostT += dt; else lostT = 0;
  if (lostT > 0.7 && performance.now() - lastResetAt > 2000){
    lostT = 0; lastResetAt = performance.now();
    resetRoute();
    showToast('已重新规划路线', '');
  }
}

function updateNav(){
  const leg = routeLegs[legIdx];
  const t = clamp(legProject(), 0, leg.len);
  const remain = Math.max(0, Math.round(leg.len - t));
  const turn = leg.turn;
  let arrow = '↑', main = '直行', sub = remain + ' 米', hot = false;
  if (turn !== 'straight' && leg.len - t < 160){
    arrow = turn === 'left' ? '←' : '→';
    main = turn === 'left' ? '左转' : '右转';
    sub = '前方 ' + remain + ' 米';
    hot = true;
  } else if (turn !== 'straight'){
    sub = remain + ' 米后' + (turn === 'left' ? '左转' : '右转');
  }
  if (navArrowEl.textContent !== arrow){
    navArrowEl.textContent = arrow;
    navArrowEl.className = 'navArrow' + (hot ? ' hot' : '');
  }
  if (navMainEl.textContent !== main) navMainEl.textContent = main;
  navSubEl.textContent = sub;
}

function updateStops(dt){
  updateLeg(dt);
  if (stationFor !== legIdx) buildStationLayer();
  if ((stopPhase === 'done' || stopPhase === 'missed') && stationDoneFor !== legIdx) stopPhase = 'drive';
  const si = stationInfo();
  if (!si){
    if (stopPhase !== 'drive') stopPhase = 'drive';
    updateNav();
    bannerTimer += dt;
    if (bannerTimer > 0.12){ bannerTimer = 0; bannerEl.classList.remove('show'); stopCntEl.textContent = served; }
    return;
  }
  const d = si.t - legProject();
  const latToStation = Math.abs((bus.position.x - si.leg.sx) * (-si.leg.dz) + (bus.position.z - si.leg.sz) * si.leg.dx);
  const nm = stopNames[served % stopNames.length];

  if (stopPhase === 'stopped' && state.doorAmt < 0.2 && Math.abs(state.v) > 2.2) stopPhase = 'drive';

  if (stopPhase === 'drive'){
    if (d <= 30 && d >= -36 && Math.abs(state.v) < 2.2){
      stopPhase = 'stopped';
      AUDIO.bell();
      showToast('到站：' + nm + '，请车门上车');
    } else if (d < -60 && latToStation < 12){
      hideStationMark();
      stopPhase = 'done'; stationDoneFor = legIdx;
      showToast('已错过站台', 'warn');
    }
  } else if (stopPhase === 'stopped'){
    if (state.doorAmt > 0.9){ stopPhase = 'boarding'; boardT = 0; }
    else if (d < -50){ hideStationMark(); stopPhase = 'done'; stationDoneFor = legIdx; showToast('乘客未上车，已驶离站台', 'warn'); }
  } else if (stopPhase === 'boarding'){
    if (state.doorAmt > 0.6) boardT += dt;
    if (boardT >= 2.0){
      stopPhase = 'ready'; served++;
      AUDIO.chime();
      showToast('乘客已上车，请关车门后继续行驶');
    }
  } else if (stopPhase === 'ready'){
    if (state.doorAmt < 0.15){
      hideStationMark();
      stopPhase = 'done'; stationDoneFor = legIdx;
      showToast('车门已关，出发！');
    }
  }

  updateNav();

  bannerTimer += dt;
  if (bannerTimer > 0.12){
    bannerTimer = 0;
    if (stopPhase === 'drive' && d < 320 && d > -50){
      bannerEl.classList.add('show');
      b1.textContent = '下一站 · ' + nm;
      b2.textContent = d > 26 ? ('前方 ' + Math.round(d) + ' 米 · 减速靠右') : '请靠右停车（车速 < 8 km/h）';
    } else if (stopPhase === 'stopped'){
      bannerEl.classList.add('show');
      b1.textContent = '已到站 · ' + nm;
      b2.textContent = '请按【车门】开门上客';
    } else if (stopPhase === 'boarding'){
      bannerEl.classList.add('show');
      b1.textContent = '乘客上车中…';
      b2.textContent = '上客完成后请关车门';
    } else if (stopPhase === 'ready'){
      bannerEl.classList.add('show');
      b1.textContent = '乘客已上车';
      b2.textContent = '请关车门后继续行驶';
    } else {
      bannerEl.classList.remove('show');
    }
    stopCntEl.textContent = served;
  }
}

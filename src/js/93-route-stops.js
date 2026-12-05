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

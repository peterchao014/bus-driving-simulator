/* ============================================================
   9. 物理
   ============================================================ */
function roadDist(){
  const x = bus.position.x, z = bus.position.z;
  const dx = Math.abs(x - Math.round(x / GRID) * GRID);
  const dz = Math.abs(z - Math.round(z / GRID) * GRID);
  let d = Math.min(dx, dz);
  /* 加油站场地与进出辅道也算路面：车速与主路一致，不抖不减速 */
  for (const r of pavedRects){
    const ox = x < r.x0 ? r.x0 - x : (x > r.x1 ? x - r.x1 : 0);
    const oz = z < r.z0 ? r.z0 - z : (z > r.z1 ? z - r.z1 : 0);
    if (ox === 0 && oz === 0) return 0;
    const dd = Math.hypot(ox, oz);
    if (dd < d) d = dd;
  }
  return d;
}

function updatePhysics(dt){
  if (keys['a']) state.wheelDeg = clamp(state.wheelDeg - 250 * dt, -MAX_WHEEL_DEG, MAX_WHEEL_DEG);
  if (keys['d']) state.wheelDeg = clamp(state.wheelDeg + 250 * dt, -MAX_WHEEL_DEG, MAX_WHEEL_DEG);

  state.gas = touchGas || !!keys['w'];
  state.brake = touchBrake || !!keys['s'];

  if (!wheelDrag && !keys['a'] && !keys['d']){
    state.wheelDeg *= Math.max(0, 1 - dt * 6.5);
    if (Math.abs(state.wheelDeg) < 0.4) state.wheelDeg = 0;
  }

  const vAbs = Math.abs(state.v);
  const steer = -(state.wheelDeg / MAX_WHEEL_DEG) * 1.02;
  const speedSteer = steer / (1 + vAbs * 0.10);
  let yawRate = vAbs > 0.25 ? state.v * Math.tan(speedSteer) / 6.8 : 0;
  const yawCap = Math.min(0.72, 11.0 / Math.max(vAbs, 1));
  yawRate = clamp(yawRate, -yawCap, yawCap);

  const dir = state.gear === 'D' ? 1 : (state.gear === 'R' ? -1 : 0);
  const cap = state.gear === 'D' ? MAX_FWD : MAX_REV;

  let accel = 0;
  if (state.gas && dir !== 0 && state.fuel > 0.5 && state.engineOn){
    const ratio = Math.min(1, Math.abs(state.v) / cap);
    accel += dir * (3.2 * (1 - ratio) + 0.45);
  }
  if (state.brake){
    const b = 8.2 * dt;
    if (Math.abs(state.v) <= b) state.v = 0;
    else state.v -= Math.sign(state.v) * b;
  }
  if (!state.gas && Math.abs(state.v) > 0.02){
    const drag = (0.55 + 0.045 * vAbs) * dt;
    if (Math.abs(state.v) <= drag) state.v = 0;
    else state.v -= Math.sign(state.v) * drag;
  }

  const off = roadDist();
  state.offroad = off > RW - 0.25;
  state.offroadBlend += ((state.offroad ? 1 : 0) - state.offroadBlend) * Math.min(1, dt * 6);
  if (state.offroad){
    accel *= 0.55;
    if (Math.abs(state.v) > 7) state.v -= Math.sign(state.v) * 2.4 * dt;
    state.v -= Math.sign(state.v) * 0.9 * dt;
  }

  state.v += accel * dt;
  state.v = clamp(state.v, -MAX_REV, MAX_FWD);
  if (Math.abs(state.v) < 0.02 && !state.gas) state.v = 0;

  state.yaw += yawRate * dt;

  const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
  bus.position.x += fx * state.v * dt;
  bus.position.z += fz * state.v * dt;
  bus.rotation.y = state.yaw;

  const moved = Math.abs(state.v) * dt;
  state.distance += moved;
  state.fuel = Math.max(4, state.fuel - moved * 0.0090);   // 油耗加快：满油约跑 11 km

  const targetTemp = 46 + Math.min(1, vAbs / MAX_FWD) * 34 + (state.gas ? 3 : 0);
  state.temp += (targetTemp - state.temp) * Math.min(1, dt * 0.022);

  const targetDoor = state.doorOpen ? 1 : 0;
  const doorSpd = dt / 2.0;   // 开关门全程 2 秒（原 3 秒，整体减 1 秒）
  state.doorAmt += clamp(targetDoor - state.doorAmt, -doorSpd, doorSpd);

  if (state.wiper) state.wiperPhase += dt * 5.4;
  AUDIO.engine(Math.min(1, Math.abs(state.v) / MAX_FWD), state.gas, state.gear === 'R', state.engineOn);

  // 起步时车门没关 → 自动关门（上客中除外）
  if (state.doorOpen && stopPhase !== 'boarding' && Math.abs(state.v) > 1.2){
    setDoorState(false);
    AUDIO.door(false);
    showToast('起步前车门未关，已自动关闭', '');
  }

  resolveCollision();

  /* 撞到 NPC 车：不做瞬间反弹，速度按 6.5m/s² 缓慢降到 0（120km/h 约 5 秒停住） */
  if (state.crashSlow){
    const dec = 6.5 * dt;
    if (Math.abs(state.v) <= dec) state.v = 0;
    else state.v -= Math.sign(state.v) * dec;
  }

  wheelSpin.rotation.z = -state.wheelDeg * Math.PI / 180;

  for (const w of wiperPivots){
    const a = state.wiper ? (0.5 - 0.5 * Math.cos(state.wiperPhase + w.phase)) : 0;
    w.obj.rotation.z = 0.06 + a * 1.1;
  }
  for (const d of doorLeaves){
    d.pivot.position.z = d.hinge - d.dir * d.leafW * state.doorAmt;
  }
}

const BUS_R = 1.85; // 已由 BUS_SHELL_R 外壳采样替代
let lastCrashToast = 0;
/* 车身外壳采样点：车长 11.2m（-5.6~+5.6），半宽 1.5m */
const BUS_HALF_L = 5.35, BUS_SHELL_R = 1.62;
const SHELL_T = [-1, -0.5, 0, 0.5, 1];

function pushOutShell(b, sx, sz, r){
  const px = Math.max(b.x0, Math.min(sx, b.x1));
  const pz = Math.max(b.z0, Math.min(sz, b.z1));
  let ddx = sx - px, ddz = sz - pz;
  let d2 = ddx * ddx + ddz * ddz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-4){
    const d = Math.sqrt(d2), push = r - d;
    bus.position.x += (ddx / d) * push;
    bus.position.z += (ddz / d) * push;
  } else {
    const L = sx - b.x0, R = b.x1 - sx, F = sz - b.z0, B = b.z1 - sz;
    const m = Math.min(L, R, F, B);
    if (m === L) bus.position.x -= (b.x0 - r) - sx;
    else if (m === R) bus.position.x += (b.x1 + r) - sx;
    else if (m === F) bus.position.z -= (b.z0 - r) - sz;
    else bus.position.z += (b.z1 + r) - sz;
  }
  return true;
}

function resolveCollision(){
  state.npcContact = false;
  const bx = bus.position.x, bz = bus.position.z;
  const yaw = state.yaw;
  const fx = -Math.sin(yaw) * BUS_HALF_L, fz = -Math.cos(yaw) * BUS_HALF_L;
  const shells = SHELL_T.map(t => [bx + fx * t, bz + fz * t]);

  /* 固定物（楼、树、路灯、站台）：硬碰，仍然弹一下 */
  let hitStatic = false;
  const testStatic = (b) => {
    for (const [sx, sz] of shells) if (pushOutShell(b, sx, sz, BUS_SHELL_R)) hitStatic = true;
  };
  for (const [, g] of cells){
    const ud = g.userData;
    if (Math.abs(ud.cx - bx) > 180 || Math.abs(ud.cz - bz) > 180) continue;
    for (const b of ud.boxes) testStatic(b);
  }
  for (const b of stationBoxes) testStatic(b);

  /* NPC 车辆：不硬弹，改为缓慢减速到 0 */
  let hitNpc = false;
  const testNpc = (b) => {
    for (const [sx, sz] of shells) if (pushOutShell(b, sx, sz, BUS_SHELL_R)) hitNpc = true;
  };
  for (const b of npcBoxes) testNpc(b);

  if (hitStatic){
    if (Math.abs(state.v) > 2 && performance.now() - lastCrashToast > 2200){
      AUDIO.thud();
      showToast('撞到障碍物了！', 'warn');
      lastCrashToast = performance.now();
    }
    state.v *= -0.2;   // 以原速度的 1/5 反向弹开
  }
  if (hitNpc){
    state.npcContact = true;
    state.crashSlow = true;   // 仅在贴着车的这几帧减速，分开后立刻能加速
    if (!state.wasNpcContact && Math.abs(state.v) > 1.5 && performance.now() - lastCrashToast > 2200){
      AUDIO.thud();
      showToast('追尾了，正在缓缓停车…', 'warn');
      lastCrashToast = performance.now();
    }
  }
  if (!hitNpc) state.crashSlow = false;   // 没再碰到 → 恢复正常油门响应
  state.wasNpcContact = hitNpc;
}

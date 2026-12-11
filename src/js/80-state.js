/* ============================================================
   7. 状态
   ============================================================ */
const state = {
  v: 0, yaw: 0, gear: 'D', wheelDeg: 0, distance: 0,
  crashSlow: false, npcContact: false,
  gas: false, brake: false,
  offroad: false, offroadBlend: 0,
  doorOpen: false, doorAmt: 0,
  engineOn: false,
  wiper: false, wiperPhase: 0,
  fuel: 100, temp: 42,
  lookYaw: 0, lookPitch: 0, lookReset: false,
};

const MAX_WHEEL_DEG = 148;
const MAX_FWD = 33.4;
const MAX_REV = 6.5;

const stopNames = ['城市广场', '人民公园', '火车站前', '科技园区', '滨江路口', '文化中心', '大学城', '体育中心'];
let legIdx = 0;          // 当前行驶段
let stopPhase = 'drive'; // drive / stopped / boarding / ready / done / missed
let boardT = 0;
let served = 0;

(function initBus(){
  const leg = routeLegs[0];
  const rx = -leg.dz, rz = leg.dx;
  bus.position.set(leg.sx + leg.dx * 30 + rx * LANE_O, 0, leg.sz + leg.dz * 30 + rz * LANE_O);
  state.yaw = 0;
  state.crashSlow = false; state.npcContact = false;
  bus.rotation.y = 0;
})();

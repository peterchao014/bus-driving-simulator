/* ============================================================
   8. 输入
   ============================================================ */
const wheelWrap = document.getElementById('wheelWrap');
const wheelRing = document.getElementById('wheelRing');
let wheelDrag = false, lastPtrAngle = 0;
let isRotated = false;
const UI_FLIP = true;   // 整个界面旋转 180°

function flip2(x, y){ return UI_FLIP ? [-x, -y] : [x, y]; }

function pointerLocal(ev, el){
  const r = el.getBoundingClientRect();
  let sx = ev.clientX - (r.left + r.width / 2);
  let sy = ev.clientY - (r.top + r.height / 2);
  if (isRotated){ const tx = sx; sx = -sy; sy = tx; }
  const f = flip2(sx, sy);
  return { x: f[0], y: f[1] };
}

wheelWrap.addEventListener('pointerdown', (e) => {
  e.preventDefault(); wheelDrag = true;
  const p = pointerLocal(e, wheelWrap);
  lastPtrAngle = Math.atan2(p.y, p.x);
  try { wheelWrap.setPointerCapture(e.pointerId); } catch(_) {}
  dismissHint();
});
wheelWrap.addEventListener('pointermove', (e) => {
  if (!wheelDrag) return;
  e.preventDefault();
  const p = pointerLocal(e, wheelWrap);
  const a = Math.atan2(p.y, p.x);
  let d = a - lastPtrAngle;
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  lastPtrAngle = a;
  state.wheelDeg = clamp(state.wheelDeg + d * 180 / Math.PI, -MAX_WHEEL_DEG, MAX_WHEEL_DEG);
});
const endWheel = () => { wheelDrag = false; };
wheelWrap.addEventListener('pointerup', endWheel);
wheelWrap.addEventListener('pointercancel', endWheel);
wheelWrap.addEventListener('lostpointercapture', endWheel);

/* ---- 拖动画面环视 ---- */
let lookDrag = false, lookPX = 0, lookPY = 0;
let tapT = 0, tapX = 0, tapY = 0, downT = 0, downX = 0, downY = 0;
canvas.addEventListener('pointerdown', (e) => {
  lookDrag = true; lookPX = e.clientX; lookPY = e.clientY;
  state.lookReset = false;             // 手指一动就取消回正
  downT = performance.now(); downX = e.clientX; downY = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch(_) {}
  dismissHint();
});
canvas.addEventListener('pointermove', (e) => {
  if (!lookDrag) return;
  let dx = e.clientX - lookPX, dy = e.clientY - lookPY;
  lookPX = e.clientX; lookPY = e.clientY;
  if (isRotated){ const lx = -dy, ly = dx; dx = lx; dy = ly; }
  const f = flip2(dx, dy); dx = f[0]; dy = f[1];
  state.lookYaw = clamp(state.lookYaw - dx * 0.0058, -3.05, 3.05);
  state.lookPitch = clamp(state.lookPitch - dy * 0.0042, -0.34, 0.30);   // 上滑抬头、下滑低头
});
const endLook = (e) => {
  lookDrag = false;
  /* 双击（两次快速轻点、几乎没移动）→ 视角回正 */
  const moved = e && ('clientX' in e)
    ? Math.hypot(e.clientX - downX, e.clientY - downY)
    : 0;
  const quick = performance.now() - downT < 260;
  if (moved < 12 && quick){
    const now = performance.now();
    if (now - tapT < 340 && Math.hypot((e ? e.clientX : 0) - tapX, (e ? e.clientY : 0) - tapY) < 40){
      state.lookReset = true;         // 标记为缓动回正
      tapT = 0;
      return;
    }
    tapT = now;
    tapX = e && ('clientX' in e) ? e.clientX : 0;
    tapY = e && ('clientY' in e) ? e.clientY : 0;
  }
};
canvas.addEventListener('pointerup', endLook);
const endLookPlain = () => { lookDrag = false; };
canvas.addEventListener('pointercancel', endLookPlain);
canvas.addEventListener('lostpointercapture', endLookPlain);

let touchGas = false, touchBrake = false;
function bindHold(el, on){
  let active = false;
  const down = (e) => {
    e.preventDefault();
    if (active) return;
    active = true; on(true); el.classList.add('pressed');
    try { el.setPointerCapture(e.pointerId); } catch(_) {}
    dismissHint();
  };
  const up = () => { if (!active) return; active = false; on(false); el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('lostpointercapture', up);
}
bindHold(document.getElementById('btnGas'), v => { touchGas = v; });
bindHold(document.getElementById('btnBrake'), v => { touchBrake = v; });

/* ---- 挡把 ---- */
const stick = document.getElementById('stick');
const knob = document.getElementById('stickKnob');
const lblD = document.getElementById('lblD'), lblN = document.getElementById('lblN'), lblR = document.getElementById('lblR');
const GEAR_POS = { 'D': 0, 'N': 0.5, 'R': 1 };
const GEAR_NAME = { 'D': 'D 前进挡', 'N': 'N 空挡', 'R': 'R 倒车挡' };
let SH = 390;
let stickDrag = false, stickPos = 0;

function knobTop(){ return 0.014 * SH + stickPos * (0.196 * SH); }
function layoutKnob(){ knob.style.top = knobTop().toFixed(1) + 'px'; }
function setLabels(){
  lblD.classList.toggle('active', state.gear === 'D');
  lblN.classList.toggle('active', state.gear === 'N');
  lblR.classList.toggle('active', state.gear === 'R');
}
function setGear(g, force){
  if (state.gear === g) return true;
  /* 车门开着 / 乘客还在上车：只允许 N 档，D、R 一律挂不上 */
  if (!force && g !== 'N' && (state.doorOpen || stopPhase === 'boarding')){
    showToast(state.doorOpen ? '车门未关，只能挂 N 档' : '乘客正在上车，请稍候', 'warn');
    stickPos = GEAR_POS[state.gear];
    layoutKnob(); setLabels();
    return false;
  }
  state.gear = g;
  gearTxt.textContent = GEAR_NAME[g];
  gearChip.style.color = g === 'D' ? '#9fe4ff' : (g === 'R' ? '#ffc48f' : '#cfd8e2');
  setLabels();
  stickPos = GEAR_POS[g];
  layoutKnob();
  dismissHint();
  return true;
}
function stickPosFromEvent(e){
  const r = stick.getBoundingClientRect();
  const halfH = (0.280 * SH) / 2;
  const p = pointerLocal(e, stick);
  const localTop = p.y + halfH;
  const travel = 0.196 * SH;
  return clamp((localTop - 0.014 * SH) / travel, 0, 1);
}
function highlightNearest(pos){
  const nearest = pos < 0.25 ? 'D' : (pos < 0.75 ? 'N' : 'R');
  lblD.classList.toggle('active', nearest === 'D');
  lblN.classList.toggle('active', nearest === 'N');
  lblR.classList.toggle('active', nearest === 'R');
}
stick.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  stickDrag = true;
  try { stick.setPointerCapture(e.pointerId); } catch(_) {}
  stickPos = stickPosFromEvent(e); layoutKnob(); highlightNearest(stickPos);
  dismissHint();
});
stick.addEventListener('pointermove', (e) => {
  if (!stickDrag) return;
  e.preventDefault();
  stickPos = stickPosFromEvent(e); layoutKnob(); highlightNearest(stickPos);
});
function endStick(){
  if (!stickDrag) return;
  stickDrag = false;
  const target = stickPos < 0.25 ? 'D' : (stickPos < 0.75 ? 'N' : 'R');
  setGear(target);
}
stick.addEventListener('pointerup', endStick);
stick.addEventListener('pointercancel', endStick);
stick.addEventListener('lostpointercapture', endStick);

/* ---- 车门 / 雨刮 ---- */
const btnDoor = document.getElementById('btnDoor');
const doorTxt = document.getElementById('doorTxt');
const btnWiper = document.getElementById('btnWiper');
const wiperTxt = document.getElementById('wiperTxt');
const btnEngine = document.getElementById('btnEngine');
const engineTxt = document.getElementById('engineTxt');
const btnSound = document.getElementById('btnSound');
const soundTxt = document.getElementById('soundTxt');
const gearTxt = document.getElementById('gearTxt');
const gearChip = document.getElementById('gearChip');

function setDoorState(open){
  state.doorOpen = open;
  if (open) setGear('N', true);   // 开门自动回空挡
  doorTxt.textContent = open ? '已开' : '已关';
  btnDoor.classList.toggle('on', open);
}

function toggleDoor(){
  if (state.doorOpen && stopPhase === 'boarding'){
    showToast('乘客正在上车，请稍候', 'warn');
    return;
  }
  if (!state.doorOpen && Math.abs(state.v) > 2.5){
    showToast('车辆未停稳，请先刹车再开门', 'warn');
    return;
  }
  setDoorState(!state.doorOpen);
  AUDIO.door(state.doorOpen);
  showToast(state.doorOpen ? '车门已打开' : '车门已关闭', '');
  dismissHint();
}
function toggleWiper(){
  state.wiper = !state.wiper;
  wiperTxt.textContent = state.wiper ? '开' : '关';
  btnWiper.classList.toggle('on', state.wiper);
  showToast(state.wiper ? '雨刮已启动' : '雨刮已关闭', '');
  dismissHint();
}
btnDoor.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleDoor(); });
btnWiper.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleWiper(); });
btnEngine.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleEngine(); });

btnSound.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const on = AUDIO.toggle();
  soundTxt.textContent = on ? '开' : '关';
  btnSound.classList.toggle('on', on);
});

/* ---- 引擎 ---- */
function toggleEngine(){
  AUDIO.init();
  state.engineOn = !state.engineOn;
  if (state.engineOn) AUDIO.engineStart();
  else AUDIO.engineStop();
  engineTxt.textContent = state.engineOn ? '开' : '关';
  btnEngine.classList.toggle('on', state.engineOn);
  showToast(state.engineOn ? '引擎已启动' : '引擎已熄火', '');
}

/* ---- 键盘 ---- */
const keys = Object.create(null);
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.key === 'ArrowUp') keys['w'] = true;
  if (e.key === 'ArrowDown') keys['s'] = true;
  if (e.key === 'ArrowLeft') keys['a'] = true;
  if (e.key === 'ArrowRight') keys['d'] = true;
  if (k === ' ' || e.key === 'Space') toggleDoor();
  if (k === 'r') toggleWiper();
  if (k === 'e') { const t = stickPos < 0.25 ? 'N' : 'D'; setGear(t); }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (e.key === 'ArrowUp') keys['w'] = false;
  if (e.key === 'ArrowDown') keys['s'] = false;
  if (e.key === 'ArrowLeft') keys['a'] = false;
  if (e.key === 'ArrowRight') keys['d'] = false;
});

/* ---- 提示 / 吐司 ---- */
const hintEl = document.getElementById('hint');
let hintGone = false;
function dismissHint(){
  if (hintGone) return;
  hintGone = true; hintEl.style.opacity = '0';
}
setTimeout(dismissHint, 10000);

const toastEl = document.getElementById('toast');
const toastTxt = document.getElementById('toastTxt');
let toastTimer = 0;
function showToast(msg, type){
  toastTxt.textContent = msg;
  toastEl.className = 'toast show' + (type === 'warn' ? ' warn' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.className = 'toast' + (type === 'warn' ? ' warn' : ''); }, 1700);
}

const odoEl = document.getElementById('odo');
const stopCntEl = document.getElementById('stopCnt');

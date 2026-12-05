/* ============================================================
   11. 视角
   ============================================================ */
let bobPhase = 0;
function updateView(dt){
  const vAbs = Math.abs(state.v);
  const n = Math.min(1, vAbs / 12);
  bobPhase += dt * (5 + vAbs * 1.1);

  let bob = Math.sin(bobPhase * 2.4) * 0.0019 * n;
  let roll = 0;
  if (state.offroadBlend > 0.02){
    bob += Math.sin(bobPhase * 9.4) * 0.0019 * state.offroadBlend;
    roll += Math.sin(bobPhase * 7.2 + 1.1) * 0.0030 * state.offroadBlend;
  }
  const steerRad = -(state.wheelDeg / MAX_WHEEL_DEG) * 0.30;
  roll += -steerRad * vAbs * 0.0040;

  if (!lookDrag){
    state.lookYaw *= Math.max(0, 1 - dt * 2.6);
    state.lookPitch *= Math.max(0, 1 - dt * 2.6);
    if (Math.abs(state.lookYaw) < 0.002) state.lookYaw = 0;
    if (Math.abs(state.lookPitch) < 0.002) state.lookPitch = 0;
  }
  camera.position.set(-0.62, 1.72 + bob, -3.02);
  camera.rotation.set(
    -0.055 + state.lookPitch + Math.sin(bobPhase * 1.7) * 0.0011 * n,
    state.lookYaw,
    roll
  );

  sky.position.set(bus.position.x, 0, bus.position.z);
  /* 地面固定：按 20 米（=贴图两个整周期）吸附，视觉上纹丝不动 */
  ground.position.x = Math.round(bus.position.x / 20) * 20;
  ground.position.z = Math.round(bus.position.z / 20) * 20;
}

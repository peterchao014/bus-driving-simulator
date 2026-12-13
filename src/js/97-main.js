/* ============================================================
   14. 主循环
   ============================================================ */
let last = performance.now();
let started = false;
let hudT = 0, dialT = 0;

/* 停在加油站附近（<17 米、几乎停稳）自动加油 */
function updateRefuel(dt){
  let near = null;
  for (const s of gasStations.values()){
    const dx = bus.position.x - s.x, dz = bus.position.z - s.z;
    if (dx * dx + dz * dz < 17 * 17){ near = s; break; }
  }
  if (near && Math.abs(state.v) < 1.6 && state.fuel < 99.6){
    state.fuel = Math.min(100, state.fuel + 24 * dt);
    if (!state.refuelShow){ state.refuelShow = true; showToast('加油站：正在加油…'); }
  } else if (!near){
    state.refuelShow = false;
  }
}

function loop(){
  requestAnimationFrame(loop);
  const now = performance.now();
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.06) dt = 0.06;
  if (dt < 0) dt = 0;

  updateChunks();
  updateTraffic(dt);
  updatePeds(dt);
  updatePhysics(dt);
  updateRefuel(dt);
  updateStops(dt);
  updateView(dt);
  wheelRing.style.transform = 'rotate(' + state.wheelDeg.toFixed(2) + 'deg)';

  if (now - hudT > 90){
    hudT = now;
    odoEl.textContent = Math.round(state.distance);
  }
  if (now - dialT > 110){
    dialT = now;
    drawCluster();
  }

  MIRROR.update(renderer);
  renderer.render(scene, camera);

  if (!started){
    started = true;
    const ld = document.getElementById('loading');
    ld.classList.add('hide');
    setTimeout(() => ld.remove(), 700);
  }
}

layout();
setLabels();
state.fuel = 100;
updateChunks();
initTraffic();
initPeds();
updateView(0.016);
drawCluster();
requestAnimationFrame(loop);

document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

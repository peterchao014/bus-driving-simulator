/* ============================================================
   14. 主循环
   ============================================================ */
let last = performance.now();
let started = false;
let hudT = 0, dialT = 0;

function loop(){
  requestAnimationFrame(loop);
  const now = performance.now();
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.06) dt = 0.06;
  if (dt < 0) dt = 0;

  updateChunks();
  updateTraffic(dt);
  updatePhysics(dt);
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
updateView(0.016);
drawCluster();
requestAnimationFrame(loop);

document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

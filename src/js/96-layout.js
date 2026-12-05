/* ============================================================
   13. 尺寸 / 横屏
   ============================================================ */
function layout(){
  const w = window.innerWidth, h = window.innerHeight;
  isRotated = h > w;
  const SW = isRotated ? h : w;
  SH = isRotated ? w : h;
  stageEl.style.width = SW + 'px';
  stageEl.style.height = SH + 'px';
  stageEl.style.transform = isRotated
    ? (UI_FLIP ? 'rotate(90deg)' : 'rotate(-90deg)')
    : (UI_FLIP ? 'rotate(180deg)' : 'none');
  stageEl.style.setProperty('--sh', SH + 'px');
  renderer.setSize(SW, SH, false);
  camera.aspect = SW / SH;
  camera.updateProjectionMatrix();
  sizeCluster();
  layoutKnob();
  drawCluster();
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);

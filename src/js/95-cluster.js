/* ============================================================
   12. 仪表盘
   ============================================================ */
const cluster = document.getElementById('cluster');
const cctx = cluster.getContext('2d');

function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sizeCluster(){
  const w = Math.round(0.560 * SH), h = Math.round(0.185 * SH);
  cluster.width = w * 2; cluster.height = h * 2;
  cluster.style.width = w + 'px';
  cluster.style.height = h + 'px';
}

function drawDial(cx, cy, r, frac, color, valueTxt, unit){
  const a0 = Math.PI * 0.72, span = Math.PI * 1.56;

  cctx.beginPath(); cctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
  cctx.fillStyle = 'rgba(10,20,32,0.55)'; cctx.fill();

  cctx.beginPath(); cctx.arc(cx, cy, r, a0, a0 + span);
  cctx.strokeStyle = 'rgba(255,255,255,0.14)';
  cctx.lineWidth = r * 0.13; cctx.lineCap = 'round'; cctx.stroke();

  const f = Math.min(1, Math.max(0, frac));
  if (f > 0.004){
    cctx.beginPath(); cctx.arc(cx, cy, r, a0, a0 + span * f);
    cctx.strokeStyle = color; cctx.lineWidth = r * 0.13; cctx.stroke();
  }

  for (let i = 0; i <= 8; i++){
    const a = a0 + span * (i / 8);
    const r1 = r * 0.86, r2 = r * 0.72;
    cctx.beginPath();
    cctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    cctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    cctx.strokeStyle = 'rgba(255,255,255,0.22)'; cctx.lineWidth = r * 0.035; cctx.stroke();
  }

  const ang = a0 + span * f;
  cctx.beginPath();
  cctx.moveTo(cx + Math.cos(ang) * r * 0.14, cy + Math.sin(ang) * r * 0.14);
  cctx.lineTo(cx + Math.cos(ang) * r * 0.70, cy + Math.sin(ang) * r * 0.70);
  cctx.strokeStyle = color; cctx.lineWidth = r * 0.09; cctx.lineCap = 'round'; cctx.stroke();
  cctx.beginPath(); cctx.arc(cx, cy, r * 0.15, 0, Math.PI * 2); cctx.fillStyle = '#e8f2ff'; cctx.fill();

  cctx.textAlign = 'center'; cctx.textBaseline = 'middle';
  cctx.fillStyle = '#f6fbff';
  cctx.font = '700 ' + (r * 0.62).toFixed(1) + 'px "PingFang SC",sans-serif';
  cctx.fillText(valueTxt, cx, cy + r * 0.30);
  cctx.fillStyle = color; cctx.globalAlpha = 0.9;
  cctx.font = '600 ' + (r * 0.36).toFixed(1) + 'px "PingFang SC",sans-serif';
  cctx.fillText(unit, cx, cy + r * 0.86);
  cctx.globalAlpha = 1;
}

function drawCluster(){
  const W = cluster.width, H = cluster.height;
  if (!W) return;
  cctx.clearRect(0, 0, W, H);
  roundRect(cctx, 2, 2, W - 4, H - 4, H * 0.20);
  cctx.fillStyle = 'rgba(7,13,21,0.72)'; cctx.fill();
  cctx.strokeStyle = 'rgba(120,185,255,0.26)'; cctx.lineWidth = 2; cctx.stroke();

  const cw = W / 3, r = H * 0.31, cy = H * 0.50;
  const spd = Math.abs(state.v) * 3.6;
  drawDial(cw * 0.5, cy, r, spd / 120, '#5ccdff', Math.round(spd) + '', 'km/h');
  drawDial(cw * 1.5, cy, r, state.fuel / 100, state.fuel < 15 ? '#ff6a58' : '#f5c451', Math.round(state.fuel) + '', '油量');
  drawDial(cw * 2.5, cy, r, (state.temp - 40) / 70, state.temp > 95 ? '#ff6a58' : '#5fdcaa', Math.round(state.temp) + '', '水温');
}

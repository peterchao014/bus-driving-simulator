/* ============================================================
   2. 程序化贴图
   ============================================================ */
function texFrom(c, rx = 1, ry = 1, srgb = true){
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function canvasOf(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const asphaltTex = (() => {
  const c = canvasOf(256, 256), x = c.getContext('2d');
  x.fillStyle = '#43484f'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 22; i++){
    x.fillStyle = `rgba(28,32,38,${0.06 + Math.random() * 0.10})`;
    x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 50, 8 + Math.random() * 26, Math.random() * 3, 0, Math.PI * 2); x.fill();
  }
  for (let i = 0; i < 4000; i++){
    const a = Math.random() * 0.16;
    x.fillStyle = Math.random() > 0.45 ? `rgba(210,220,230,${a})` : `rgba(18,22,28,${a})`;
    const s = 1 + Math.random() * 2.4;
    x.fillRect(Math.random() * 256, Math.random() * 256, s, s);
  }
  return texFrom(c, 1, 1);
})();

const grassTex = (() => {
  const c = canvasOf(256, 256), x = c.getContext('2d');
  x.fillStyle = '#6a854a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++){
    const a = Math.random() * 0.32, g = Math.random();
    x.fillStyle = g > .6 ? `rgba(150,175,100,${a})` : (g > .3 ? `rgba(88,110,60,${a})` : `rgba(52,68,40,${a})`);
    const s = 1 + Math.random() * 3;
    x.fillRect(Math.random() * 256, Math.random() * 256, s, s * 1.6);
  }
  return texFrom(c, 240, 240);
})();

const walkTex = (() => {
  const c = canvasOf(128, 128), x = c.getContext('2d');
  x.fillStyle = '#a7acb3'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++){
    x.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '60,66,72'},${Math.random() * 0.10})`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  x.strokeStyle = 'rgba(60,66,74,.5)'; x.lineWidth = 2;
  x.strokeRect(0, 0, 64, 64); x.strokeRect(64, 64, 64, 64); x.strokeRect(64, 0, 64, 64); x.strokeRect(0, 64, 64, 64);
  return texFrom(c, 1, 1);
})();

function facadeTex(base, win, lit){
  const c = canvasOf(128, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 256);
  const rows = 12, cols = 5, cw = 128 / cols, ch = 256 / rows;
  for (let r = 0; r < rows; r++){
    for (let col = 0; col < cols; col++){
      const px = col * cw + cw * 0.20, py = r * ch + ch * 0.18, ww = cw * 0.60, hh = ch * 0.54;
      x.fillStyle = Math.random() < 0.30 ? lit : win;
      x.fillRect(px, py, ww, hh);
      x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(px, py, ww, hh * 0.28);
      x.strokeStyle = 'rgba(20,26,34,.35)'; x.lineWidth = 1; x.strokeRect(px, py, ww, hh);
    }
    x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, r * ch + ch * 0.95, 128, 1.5);
  }
  return texFrom(c, 1, 1);
}

function shopTex(base){
  const c = canvasOf(128, 128), x = c.getContext('2d');
  x.fillStyle = '#3c4148'; x.fillRect(0, 0, 128, 128);
  const g = x.createLinearGradient(0, 30, 0, 128);
  g.addColorStop(0, '#6e8391'); g.addColorStop(1, '#2a343c');
  x.fillStyle = g; x.fillRect(8, 34, 112, 94);
  x.fillStyle = 'rgba(255,255,255,.25)';
  for (let i = 0; i < 3; i++) x.fillRect(14 + i * 38, 38, 10, 86);
  x.fillStyle = base; x.fillRect(0, 0, 128, 30);
  return texFrom(c, 1, 1);
}

const skyTex = (() => {
  const c = canvasOf(512, 512), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#2e63aa'); g.addColorStop(0.34, '#5c95d2');
  g.addColorStop(0.62, '#a8cbeb'); g.addColorStop(0.80, '#dcebf9'); g.addColorStop(1.00, '#eef5fb');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++){
    const cx = Math.random() * 512, cy = 210 + Math.random() * 120, rr = 40 + Math.random() * 90;
    const cg = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
    cg.addColorStop(0, 'rgba(255,255,255,.42)'); cg.addColorStop(0.55, 'rgba(255,255,255,.18)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill();
  }
  const sg = x.createRadialGradient(330, 190, 6, 330, 190, 120);
  sg.addColorStop(0, 'rgba(255,248,225,.8)'); sg.addColorStop(0.3, 'rgba(255,240,205,.32)');
  sg.addColorStop(1, 'rgba(255,240,205,0)');
  x.fillStyle = sg; x.beginPath(); x.arc(330, 190, 120, 0, Math.PI * 2); x.fill();
  const t = texFrom(c, 1, 1);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
})();

/* ============================================================
   3. 材质
   ============================================================ */
const lam = (o) => new THREE.MeshLambertMaterial(o);
const MAT = {
  road: lam({ map: asphaltTex }),
  ground: lam({ map: grassTex }),
  walk: lam({ map: walkTex }),
  curb: lam({ color: 0xb6bbc2 }),
  lineWhite: new THREE.MeshBasicMaterial({ color: 0xf2f5f8 }),
  lineYellow: new THREE.MeshBasicMaterial({ color: 0xf0c34a }),
  roof: lam({ color: 0x717981 }),
  trunk: lam({ color: 0x6a5240 }),
  leaf: lam({ color: 0x527f3e }),
  pole: lam({ color: 0x8b949d }),
  lampGlow: new THREE.MeshBasicMaterial({ color: 0xfff3cf }),
  glassDark: lam({ color: 0x2f4453 }),
  sign: lam({ color: 0x2f6fa8 }),
  metal: lam({ color: 0xb7c2cd }),
  stopMark: new THREE.MeshBasicMaterial({
    map: (() => {
      const c = canvasOf(128, 256), x = c.getContext('2d');
      x.clearRect(0, 0, 128, 256);
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(46,224,122,0.62)');
      g.addColorStop(0.5, 'rgba(46,224,122,0.44)');
      g.addColorStop(1, 'rgba(46,224,122,0.62)');
      x.fillStyle = g;
      const r = 16;
      x.beginPath();
      x.moveTo(10 + r, 10); x.lineTo(118 - r, 10); x.quadraticCurveTo(118, 10, 118, 10 + r);
      x.lineTo(118, 246 - r); x.quadraticCurveTo(118, 246, 118 - r, 246);
      x.lineTo(10 + r, 246); x.quadraticCurveTo(10, 246, 10, 246 - r);
      x.lineTo(10, 10 + r); x.quadraticCurveTo(10, 10, 10 + r, 10);
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(180,255,215,1)'; x.lineWidth = 8; x.stroke();
      x.fillStyle = 'rgba(235,255,245,0.92)';
      x.font = '700 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.translate(64, 128); x.rotate(-Math.PI / 2);
      x.fillText('停 车 位', 0, 0); x.restore();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })(),
    transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide
  }),
  building: [
    lam({ map: facadeTex('#c9ced6', '#3c5566', '#ffe7ae') }),
    lam({ map: facadeTex('#c1b8a9', '#44606c', '#ffe0a0') }),
    lam({ map: facadeTex('#aebbc7', '#37505f', '#ffe9b8') }),
    lam({ map: facadeTex('#d2c8b8', '#3f5b69', '#fff0bb') }),
  ],
  shop: [lam({ map: shopTex('#b8443c') }), lam({ map: shopTex('#1f7a6a') }), lam({ map: shopTex('#c99327') })],
};

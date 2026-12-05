/* ============================================================
   4. 天空 & 地面（固定不动）
   ============================================================ */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(560, 32, 20),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
);
scene.add(sky);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), MAT.ground);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.16;
scene.add(ground);

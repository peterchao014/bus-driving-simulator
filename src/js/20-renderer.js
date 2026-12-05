/* ============================================================
   1. 渲染器 / 场景 / 相机
   ============================================================ */
const stageEl = document.getElementById('stage');
const canvas = document.getElementById('webgl');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe0f0, 40, 215);

const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.14, 700);
camera.rotation.order = 'YXZ';

const hemi = new THREE.HemisphereLight(0xe9f3ff, 0x585e4c, 1.15);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xfff2dc, 1.45);
sunLight.position.set(80, 120, 40);
scene.add(sunLight);
const fillLight = new THREE.DirectionalLight(0xa8c8ea, 0.34);
fillLight.position.set(-70, 50, -50);
scene.add(fillLight);
